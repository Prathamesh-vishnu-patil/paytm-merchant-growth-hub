const DAY = 864e5, IST = 198e5;
export const rs = p => '₹' + (p / 100).toLocaleString('en-IN');
const sum = (a, f) => a.reduce((n, x) => n + f(x), 0);
const pct = (a, b) => b ? Math.round(a / b * 1000) / 10 : 0;
export function reconcile(txns, sets, now = Date.now()) {
  const by = {}; for (const s of sets) (by[s.txn_id] ??= []).push(s);
  return txns.map(t => {
    const list = by[t.id] || [], expected = t.status === 'success' ? t.amount_paise - t.refund_paise - t.fee_paise : 0, actual = sum(list, s => s.amount_paise);
    let state = 'reconciled', why = '', next = '';
    if (t.status !== 'success') { state = 'not_due'; if (list.length) { state = 'mismatch'; why = `A ${t.status} payment has a settlement record.`; next = 'Ask support to verify the payment status.' } }
    else if (list.length > 1) { state = 'duplicate'; why = `${list.length} settlement records exist for one payment.`; next = 'Check your bank statement for a double credit before acting.' }
    else if (!list.length && expected > 0) { const old = now - Date.parse(t.created_at) > 2 * DAY; state = old ? 'overdue' : 'pending'; why = old ? 'No settlement record after 2 days.' : 'Payment succeeded; settlement is still within the 2-day demo window.'; next = old ? 'Raise a support case with the reference ID.' : 'No action yet. Check again tomorrow.' }
    else if (list.length && actual !== expected) { state = 'mismatch'; why = `Expected ${rs(expected)} (amount - refund - fee) but ${rs(actual)} was recorded, a gap of ${rs(expected - actual)}.`; next = 'Compare with your bank credit, then raise a case for the gap.' }
    else if (list.length && !list[0].reference) { state = 'missing_ref'; why = 'Amount matches but the bank reference is missing.'; next = 'Request the bank reference from support.' }
    return { ...t, expected_paise: expected, settled_paise: actual, settlement_status: state, why, next };
  });
}
export function totals(rows) {
  const ok = rows.filter(t => t.status === 'success'), failed = rows.filter(t => t.status === 'failed').length, pending = rows.filter(t => t.status === 'pending').length;
  const gross = sum(ok, t => t.amount_paise), refunds = sum(ok, t => t.refund_paise);
  return {
    gross, refunds, net: gross - refunds, fees: sum(ok, t => t.fee_paise), expected: sum(ok, t => t.expected_paise), settled: sum(ok, t => t.settled_paise),
    unsettled: sum(ok.filter(t => ['pending', 'overdue'].includes(t.settlement_status)), t => t.expected_paise),
    success: ok.length, failed, pending, average: ok.length ? Math.round(gross / ok.length) : 0, failureRate: pct(failed, ok.length + failed), successRate: pct(ok.length, ok.length + failed)
  };
}
export function range(rows, days, now = Date.now()) {
  const start = Math.floor((now + IST) / DAY) * DAY - IST - (days - 1) * DAY, w = (a, b) => rows.filter(t => { const x = Date.parse(t.created_at); return x >= a && x <= b });
  return [w(start, now), w(start - days * DAY, now - days * DAY)];
}
export function analytics(rows, days, now) {
  const [cur, prev] = range(rows, days, now), T = totals(cur), P = totals(prev), trend = {}, hours = Array(24).fill(0), week = Array(7).fill(0), methods = {};
  for (const t of cur) {
    const d = new Date(Date.parse(t.created_at) + IST), ok = t.status === 'success';
    const key = days === 1 ? d.getUTCHours() + ':00' : d.toISOString().slice(5, 10); trend[key] ??= 0;
    if (ok) { trend[key] += (t.amount_paise - t.refund_paise) / 100; hours[d.getUTCHours()]++; week[d.getUTCDay()]++ }
    (methods[t.method] ??= []).push(t)
  }
  const peak = hours.indexOf(Math.max(...hours)), change = P.net ? pct(T.net - P.net, P.net) : null;
  return {
    ...T, previous: P, change,
    trend: Object.entries(trend).sort((a, b) => parseFloat(a[0].replace('-', '.')) - parseFloat(b[0].replace('-', '.'))).map(([label, sales]) => ({ label, sales })),
    methods: Object.entries(methods).map(([method, r]) => { const x = totals(r); return { method, count: r.length, value: x.gross, successRate: x.successRate, failureRate: x.failureRate, previousSuccessRate: totals(prev.filter(t => t.method === method)).successRate } }),
    peakHour: T.success ? `${peak}:00-${peak + 1}:00` : null, weekdays: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day, i) => ({ day, count: week[i] }))
  };
}
export function insights(rows, reviews, now = Date.now()) {
  const [cur, prev] = range(rows, 7, now), a = totals(cur), b = totals(prev), A = analytics(rows, 30, now), out = [];
  const add = (id, priority, title, evidence, why, action, page) => out.push({ id, priority, title, evidence, why, action, page, status: reviews[id]?.status || 'open' });
  if (a.failureRate > b.failureRate + 2) add('rec-failures', 'High', 'Payment failures have risen', `${a.failureRate}% in the last 7 days, ${b.failureRate}% before.`, 'Failed payments can lose sales.', 'Check counter network and offer a second payment option.', 'Transactions');
  const bad = rows.filter(t => !['reconciled', 'pending', 'not_due'].includes(t.settlement_status));
  if (bad.length) add('rec-recon', 'High', 'Settlements need checking', `${bad.length} records are overdue, mismatched, duplicated or lack a reference.`, 'Money may not match your bank account.', 'Review each one in reconciliation.', 'Reconciliation');
  if (b.net && a.net < b.net * .9) add('rec-decline', 'Medium', 'Sales are down', `${rs(a.net)} this week against ${rs(b.net)}.`, 'An early check can find a cause.', 'Compare busy hours and payment methods.', 'Analytics');
  if (A.peakHour) add('rec-peak', 'Low', 'Prepare for your busiest hour', `Most successful payments in 30 days: ${A.peakHour}.`, 'A ready counter means shorter queues.', 'Keep your QR visible and staff ready.', 'Analytics');
  const pending = rows.filter(t => t.status === 'pending');
  if (pending.length) add('rec-pending', 'Medium', 'Confirm pending payments', `${pending.length} payments are pending.`, 'Pending is not paid.', 'Do not treat these as received until they succeed.', 'Transactions');
  return out;
}
export function health(rows, now) {
  const [cur, prev] = range(rows, 7, now), a = totals(cur), b = totals(prev), open = rows.filter(t => ['overdue', 'mismatch', 'duplicate', 'missing_ref'].includes(t.settlement_status) && t.review !== 'resolved').length;
  const parts = { 'Payment failures': Math.min(40, Math.round(a.failureRate * 3)), 'Unresolved settlement issues': Math.min(30, open * 2), 'Sales decline': b.net ? Math.min(20, Math.max(0, Math.round((b.net - a.net) / b.net * 50))) : 0 };
  return { score: 100 - sum(Object.values(parts), x => x), parts, open };
}
