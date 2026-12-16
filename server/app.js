import express from 'express';
import { seed } from './seed.js';
import * as L from './logic.js';
const bad = (status, message) => Object.assign(new Error(message), { status });
export function createApp(db) {
  const app = express(); app.use(express.json({ limit: '10kb' }));
  const api = express.Router(), get = (p, f) => api.get(p, async (q, r, n) => { try { r.json({ data: await f(q, r) }) } catch (e) { n(e) } });
  async function load(q) {
    const id = q.query.merchant || (q.route?.path?.toString().includes('/merchants/:id') && q.params.id) || 'm1', merchant = (await db.all('merchants')).find(m => m.id === id);
    if (!merchant) throw bad(404, 'Merchant not found');
    const reviews = Object.fromEntries((await db.all('reviews', id)).map(r => [r.id.slice(id.length + 1), r]));
    const rows = L.reconcile(await db.all('transactions', id), await db.all('settlements', id)).map(t => ({ ...t, review: reviews[t.id]?.status || 'open', note: reviews[t.id]?.note || '' })).sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
    return { id, merchant, rows, reviews };
  }
  const days = q => { const d = Number(q.query.days || 7); if (![1, 7, 30].includes(d)) throw bad(400, 'days must be 1, 7 or 30'); return d };
  const issues = rows => rows.filter(t => !['reconciled', 'not_due'].includes(t.settlement_status));
  function filter(rows, q) {
    const { search = '', status, method, settlement, from, to } = q;
    for (const d of [from, to]) if (d && !/^\d{4}-\d\d-\d\d$/.test(d)) throw bad(400, 'Dates must be YYYY-MM-DD');
    if (status && !['success', 'failed', 'pending', 'refunded'].includes(status)) throw bad(400, 'Invalid status');
    return rows.filter(t => (!search || (t.id + ' ' + t.ref).toLowerCase().includes(String(search).toLowerCase())) && (!status || (status === 'refunded' ? t.refund_paise > 0 : t.status === status)) && (!method || t.method === method) && (!settlement || t.settlement_status === settlement) && (!from || Date.parse(t.created_at) >= Date.parse(from + 'T00:00:00+05:30')) && (!to || Date.parse(t.created_at) <= Date.parse(to + 'T23:59:59+05:30')));
  }
  get('/health', async () => ({ ok: true, mode: db.mode, merchants: (await db.all('merchants')).length }));
  get('/merchants', () => db.all('merchants'));
  get('/merchants/:id', async q => (await load(q)).merchant);
  get(['/merchants/:id/analytics', '/analytics/sales', '/analytics/payment-methods'], async q => L.analytics((await load(q)).rows, days(q)));
  get('/dashboard', async q => { const { merchant, rows, reviews } = await load(q); return { merchant, ...L.analytics(rows, days(q)), health: L.health(rows), recommendations: L.insights(rows, reviews).filter(r => r.status === 'open') } });
  get('/transactions', async q => { const all = filter((await load(q)).rows, q.query), page = Number(q.query.page || 1); if (!Number.isInteger(page) || page < 1) throw bad(400, 'Invalid page'); return { total: all.length, page, pages: Math.max(1, Math.ceil(all.length / 20)), items: all.slice((page - 1) * 20, page * 20) } });
  get('/transactions/:id', async q => { const t = (await load(q)).rows.find(t => t.id === q.params.id); if (!t) throw bad(404, 'Transaction not found'); return t });
  get('/reconciliation/summary', async q => L.totals((await load(q)).rows));
  get('/reconciliation/issues', async q => issues((await load(q)).rows));
  get('/analytics/payment-health', async q => { const { rows, reviews } = await load(q); const seen = {}; const dup = []; for (const t of [...rows].reverse()) { const k = t.method + t.amount_paise, at = Date.parse(t.created_at); if (t.status === 'success' && seen[k] && at - seen[k] < 12e4) dup.push(t.ref); seen[k] = at } return { health: L.health(rows), alerts: L.insights(rows, reviews), possibleDuplicates: dup } });
  get('/recommendations', async q => { const x = await load(q); return L.insights(x.rows, x.reviews) });
  get('/notifications', async q => { const x = await load(q); return L.insights(x.rows, x.reviews).filter(r => r.status === 'open' && r.priority === 'High') });
  get(['/engagement', '/rewards'], async q => {
    const { rows, reviews } = await load(q), [c] = L.range(rows, 30), t = L.totals(c), n = Object.values(reviews).length;
    return { milestones: [['100 successful payments in 30 days', t.success, 100, 'Demo badge: Busy counter'], ['95% success rate in 30 days', t.successRate, 95, 'Demo badge: Smooth payments'], ['Act on 3 issues or suggestions', n, 3, 'Demo badge: Books in order']].map(([title, value, target, reward]) => ({ title, value, target, reward, done: value >= target })), history: Object.entries(reviews).map(([key, r]) => ({ key, ...r })).sort((a, b) => Date.parse(b.updated_at) - Date.parse(a.updated_at)) }
  });
  get('/growth/overview', async q => {
    let ms = await db.all('merchants'); if (q.query.category) ms = ms.filter(m => m.category === q.query.category);
    const list = []; for (const m of ms) {
      const { rows, reviews } = await load({ query: { merchant: m.id } }), [c, p] = L.range(rows, 7), a = L.totals(c), b = L.totals(p), h = L.health(rows);
      list.push({ ...m, successRate: a.successRate, failureRate: a.failureRate, payments: a.success, previousPayments: b.success, net: a.net, openIssues: h.open, actions: Object.keys(reviews).length, needsSupport: h.score < 70 || (b.success > 0 && a.success < b.success * .8) })
    }
    return { total: list.length, active: list.filter(m => m.payments > 0).length, retained: list.filter(m => m.payments && m.previousPayments).length, needsSupport: list.filter(m => m.needsSupport).length, engaged: list.filter(m => m.actions).length, merchants: list }
  });
  const patch = kind => async (q, r, n) => {
    try {
      const { id, rows, reviews } = await load(q), { status, note = '' } = q.body || {}, key = q.params.id;
      const allowed = kind === 'issue' ? ['reviewed', 'escalated', 'resolved', 'open'] : ['acknowledged', 'dismissed', 'completed', 'open'];
      if (!allowed.includes(status) || typeof note !== 'string' || note.length > 300) throw bad(400, 'Invalid status or note');
      if (!(kind === 'issue' ? issues(rows) : L.insights(rows, reviews)).some(x => x.id === key)) throw bad(404, 'Item not found');
      if (kind === 'issue' && status === 'resolved' && !note.trim()) throw bad(400, 'Add a note saying how it was resolved');
      const row = { id: `${id}:${key}`, merchant_id: id, status, note, updated_at: new Date().toISOString() }; await db.put('reviews', [row]); r.json({ data: row })
    } catch (e) { n(e) }
  };
  api.patch('/reconciliation/issues/:id', patch('issue'));
  api.patch(['/recommendations/:id', '/notifications/:id'], patch('rec'));
  api.get('/reports/transactions.csv', async (q, r, n) => {
    try {
      const rows = filter((await load(q)).rows, q.query); const cols = ['ref', 'created_at', 'method', 'status', 'amount_paise', 'refund_paise', 'fee_paise', 'expected_paise', 'settled_paise', 'settlement_status'];
      r.type('text/csv').attachment('demo-transactions.csv').send([cols.map(c => c.replace('_paise', '_inr')), ...rows.map(t => cols.map(c => c.endsWith('paise') ? (t[c] / 100).toFixed(2) : t[c]))].map(x => x.join(',')).join('\n'))
    } catch (e) { n(e) }
  });
  api.post('/demo/reset', async (q, r, n) => { try { if (q.body?.confirm !== 'RESET') throw bad(400, 'Send {"confirm":"RESET"}'); await seed(db); r.json({ data: { reset: true } }) } catch (e) { n(e) } });
  api.use((q, r) => r.status(404).json({ error: 'Unknown API route' }));
  app.use('/api', api);
  app.use((e, q, r, n) => { const s = e.status || 500; if (s === 500) console.error(e.message); r.status(s).json({ error: s === 500 ? 'Server or database error. Check the terminal.' : e.message }) });
  return app;
}
