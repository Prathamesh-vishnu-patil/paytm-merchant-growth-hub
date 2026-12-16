import { createRoot } from 'react-dom/client';
import { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import './style.css';
const rs = p => '₹' + (p / 100).toLocaleString('en-IN');
const when = d => new Date(d).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
const api = async (url, o) => { const r = await fetch('/api' + url, o && { method: o.method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(o.body) }); const j = await r.json(); if (!r.ok) throw new Error(j.error); return j.data };
function useApi(url, v) { const [s, set] = useState({}); useEffect(() => { let live = true; set({}); api(url).then(data => live && set({ data, url }), e => live && set({ error: e.message, url })); return () => { live = false } }, [url, v]); return s.url === url ? s : {} }
const Load = ({ url, v, children }) => { const { data, error } = useApi(url, v); return error ? <section role="alert">{error}</section> : data ? children(data) : <p>Loading…</p> };
const Stats = ({ items }) => <div className="stats">{items.map(([l, v, h]) => <div key={l} title={h}>{l}<b>{v}</b></div>)}</div>;
const Table = ({ head, rows }) => rows.length ? <table><thead><tr>{head.map(h => <th key={h}>{h}</th>)}</tr></thead><tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody></table> : <p>Nothing to show. Try another filter or period.</p>;
const Chart = ({ data, x, y }) => <ResponsiveContainer height={230}><BarChart data={data}><XAxis dataKey={x} /><YAxis /><Tooltip /><Bar dataKey={y} fill="#0b63c5" /></BarChart></ResponsiveContainer>;
const label = s => s.replace('_', ' ');

function App() {
  const [page, setPage] = useState('Dashboard'), [m, setM] = useState('m1'), [days, setDays] = useState(7), [v, setV] = useState(0), [tx, setTx] = useState(null), [msg, setMsg] = useState('');
  const [f, setF] = useState({ search: '', status: '', method: '', settlement: '', from: '', to: '', page: 1 });
  const q = `merchant=${m}`, qs = new URLSearchParams({ merchant: m, ...f }).toString();
  const act = async (url, body, method = 'PATCH') => { try { await api(url, { method, body }); setMsg('Saved in the active database.'); setV(v + 1) } catch (e) { setMsg(e.message) } };
  const go = p => { setPage(p); setTx(null); setMsg('') };
  const Recs = ({ items }) => items.length ? items.map(r => <section key={r.id}><h3>{r.title} ({r.priority} priority)</h3><p>{r.evidence} {r.why}</p><p><b>Next:</b> {r.action}</p><button className="on" onClick={() => go(r.page)}>Open {r.page.toLowerCase()}</button> {['acknowledged', 'completed', 'dismissed'].map(s => <button key={s} disabled={r.status === s} onClick={() => act(`/recommendations/${r.id}?${q}`, { status: s })}>{{ acknowledged: 'Acknowledge', completed: 'Complete', dismissed: 'Dismiss' }[s]}</button>)} <span>Status: {r.status}</span></section>) : <section>No suggestions right now.</section>;
  const Detail = ({ t }) => {
    const [note, setNote] = useState(t.note); const save = s => { act(`/reconciliation/issues/${t.id}?${q}`, { status: s, note }); setTx(null) }; return <section><h2>{t.ref}</h2><p>{rs(t.amount_paise)} by {t.method} on {when(t.created_at)}</p>
      <p>Payment: <b>{t.status}</b>. Settlement: <b>{label(t.settlement_status)}</b>.</p><p>Refund {rs(t.refund_paise)}, fee {rs(t.fee_paise)}, expected {rs(t.expected_paise)}, recorded {rs(t.settled_paise)}.</p>
      {t.why && <><p><b>Why:</b> {t.why}</p><p><b>What to do:</b> {t.next}</p><input aria-label="Note" placeholder="Note (needed to resolve)" maxLength="300" value={note} onChange={e => setNote(e.target.value)} /> <button onClick={() => save('reviewed')}>Mark reviewed</button> <button onClick={() => save('escalated')}>Open support case</button> <button onClick={() => save('resolved')}>Mark resolved</button><p className="note">Review status: {t.review}. This tracks your follow-up; it never changes the amounts. Demo cases are not sent to Paytm.</p></>}
      <button onClick={() => setTx(null)}>Close</button></section>
  };
  const rows = list => list.map(t => [<button onClick={() => setTx(t)}>{t.ref}</button>, when(t.created_at), t.method, rs(t.amount_paise), t.status + (t.refund_paise ? ' (refunded)' : ''), label(t.settlement_status), t.review]);
  const head = ['Reference', 'Time', 'Method', 'Amount', 'Payment', 'Settlement', 'Follow-up'];
  const sel = (k, all, opts) => <select aria-label={all} value={f[k]} onChange={e => setF({ ...f, [k]: e.target.value, page: 1 })}><option value="">{all}</option>{opts.map(o => <option key={o} value={o}>{label(o)}</option>)}</select>;
  return <>
    <header><h1>Merchant Growth Hub</h1><Load url="/health" v={v}>{h => <b>{h.mode === 'offline' ? 'Local Offline Demo Mode' : 'Supabase Cloud Mode'}</b>}</Load>
      <Load url="/merchants" v={v}>{l => <select aria-label="Merchant (demo selector, not a login)" value={m} onChange={e => { setM(e.target.value); setTx(null) }}>{l.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select>}</Load></header>
    <nav>{['Dashboard', 'Analytics', 'Transactions', 'Reconciliation', 'Rewards', 'Paytm console'].map(p => <button key={p} className={p === page ? 'on' : ''} onClick={() => go(p)}>{p}</button>)}</nav>
    <main><p className="note">Independent hackathon prototype, not an official Paytm product. All data and rewards are simulated.</p>
      <p role="status">{msg}</p>
      {tx && <Detail key={tx.id} t={tx} />}
      {['Dashboard', 'Analytics'].includes(page) && <><div>{[[1, 'Today'], [7, 'Last 7 days'], [30, 'Last 30 days']].map(([d, l]) => <button key={d} className={d === days ? 'on' : ''} onClick={() => setDays(d)}>{l}</button>)}</div>
        <Load url={`/dashboard?${q}&days=${days}`} v={v}>{d => <><Stats items={[['Sales after refunds', rs(d.net)], ['Change vs previous period', d.change === null ? 'No data' : d.change + '%'], ['Successful payments', d.success], ['Average payment', rs(d.average)], ['Failed', d.failed], ['Pending', d.pending], ['Settled', rs(d.settled), 'Recorded settlements for payments in this period'], ['Unsettled', rs(d.unsettled), 'Successful, but no settlement record'], ['Business health', d.health.score + '/100', Object.entries(d.health.parts).map(([k, x]) => `${k}: -${x}`).join(', ')]]} />
          <p className="note">Health score starts at 100 and subtracts: {Object.entries(d.health.parts).map(([k, x]) => `${k} ${x}`).join(', ')}.</p>
          <section><h2>Sales (₹)</h2><Chart data={d.trend} x="label" y="sales" /></section>
          <section><h2>Payment methods</h2><Table head={['Method', 'Attempts', 'Value', 'Success', 'Failure', 'Success before']} rows={d.methods.map(x => [x.method, x.count, rs(x.value), x.successRate + '%', x.failureRate + '%', x.previousSuccessRate + '%'])} /></section>
          {page === 'Analytics' ? <section><h2>Successful payments by weekday</h2><p>Busiest hour: {d.peakHour || 'no data'}. Success rate {d.successRate}%, previously {d.previous.successRate}%.</p><Chart data={d.weekdays} x="day" y="count" /></section> : <><h2>What needs attention</h2><Recs items={d.recommendations} /></>}</>}</Load></>}
      {page === 'Transactions' && <section><input aria-label="Search" placeholder="Search reference or ID" value={f.search} onChange={e => setF({ ...f, search: e.target.value, page: 1 })} /> {sel('status', 'All payments', ['success', 'failed', 'pending', 'refunded'])} {sel('method', 'All methods', ['UPI', 'Card', 'Wallet'])} {sel('settlement', 'All settlements', ['reconciled', 'pending', 'overdue', 'mismatch', 'duplicate', 'missing_ref', 'not_due'])} {['from', 'to'].map(k => <label key={k}> {k} <input type="date" value={f[k]} onChange={e => setF({ ...f, [k]: e.target.value, page: 1 })} /></label>)} <a className="btn" href={`/api/reports/transactions.csv?${qs}`}>Export CSV</a>
        <Load url={`/transactions?${qs}`} v={v}>{d => <><Table head={head} rows={rows(d.items)} /><p>{d.total} results, page {d.page} of {d.pages}</p><button disabled={d.page <= 1} onClick={() => setF({ ...f, page: f.page - 1 })}>Previous</button> <button disabled={d.page >= d.pages} onClick={() => setF({ ...f, page: f.page + 1 })}>Next</button></>}</Load></section>}
      {page === 'Reconciliation' && <><Load url={`/reconciliation/summary?${q}`} v={v}>{s => <Stats items={[['Gross collections', rs(s.gross)], ['Refunds', rs(s.refunds)], ['Net collections', rs(s.net)], ['Fees', rs(s.fees)], ['Expected settlement', rs(s.expected)], ['Recorded settlement', rs(s.settled)], ['Awaiting settlement', rs(s.unsettled)]]} />}</Load>
        <Load url={`/reconciliation/issues?${q}`} v={v}>{d => <section><h2>Items to check (select a reference)</h2><Table head={head} rows={rows(d)} /></section>}</Load></>}
      {page === 'Rewards' && <Load url={`/engagement?${q}`} v={v}>{d => <><section><h2>Demo milestones</h2><Table head={['Goal', 'Progress', 'Demo reward']} rows={d.milestones.map(x => [x.title, <><progress max={x.target} value={x.value} /> {x.value}/{x.target}</>, x.done ? x.reward : 'Not yet'])} /><p className="note">Hypothetical badges with no money value.</p></section><section><h2>Your activity</h2><Table head={['Item', 'Status', 'Note', 'When']} rows={d.history.map(h => [h.key, h.status, h.note, when(h.updated_at)])} /></section></>}</Load>}
      {page === 'Paytm console' && <><select aria-label="Category" value={f.category || ''} onChange={e => setF({ ...f, category: e.target.value })}><option value="">All categories</option>{['Grocery', 'Food', 'Apparel'].map(c => <option key={c}>{c}</option>)}</select>
        <Load url={`/growth/overview?category=${f.category || ''}`} v={v}>{d => <><Stats items={[['Merchants', d.total], ['Active (7 days)', d.active, 'At least one successful payment'], ['Retained', d.retained, 'Active this week and last week'], ['Acted on a suggestion or issue', d.engaged], ['May need support', d.needsSupport, 'Health below 70 or payments down over 20%']]} /><section><Table head={['Merchant', 'Region', 'Success rate', 'Payments (was)', 'Open issues', 'Suggested intervention']} rows={d.merchants.map(x => [<button onClick={() => { setM(x.id); go('Dashboard') }}>{x.name}</button>, x.region, x.successRate + '%', `${x.payments} (${x.previousPayments})`, x.openIssues, x.needsSupport ? 'Call to help with issues' : 'No action needed'])} /><p className="note">Calculated from simulated data. A real deployment would measure these with consented, aggregated data.</p></section></>}</Load>
        <button onClick={() => confirm('Reset all demo data in the active database?') && act('/demo/reset', { confirm: 'RESET' }, 'POST')}>Reset demo data</button></>}
    </main></>;
}
createRoot(document.getElementById('root')).render(<App />);
