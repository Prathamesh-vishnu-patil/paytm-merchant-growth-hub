import { createRoot } from 'react-dom/client';
import { useEffect, useRef, useState } from 'react';
import { BrandBadge, Icon, PaytmLogo } from './components/Icons.jsx';
import { HealthRing, SalesBarChart, SparkWave, WeekdayBarChart } from './components/Charts.jsx';
import { DetailModal, StatusPill } from './components/DetailModal.jsx';
import './style.css';

const rs = p => '₹' + (p / 100).toLocaleString('en-IN');
const when = d => new Date(d).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
const label = s => String(s || '').replace('_', ' ');

const api = async (url, o) => {
  const r = await fetch(
    '/api' + url,
    o && {
      method: o.method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(o.body),
    }
  );
  const j = await r.json();
  if (!r.ok) throw new Error(j.error);
  return j.data;
};

function useApi(url, v) {
  const [s, set] = useState({});
  useEffect(() => {
    let live = true;
    set({});
    api(url).then(
      data => live && set({ data, url }),
      e => live && set({ error: e.message, url })
    );
    return () => {
      live = false;
    };
  }, [url, v]);
  return s.url === url ? s : {};
}

const Load = ({ url, v, children }) => {
  const { data, error } = useApi(url, v);
  if (error) return <section className="alert-card" role="alert">{error}</section>;
  if (!data) return <section className="glass-card loading-card">Loading data…</section>;
  return children(data);
};

const Table = ({ head, rows, emptyText = 'Nothing to show. Try another filter or period.' }) =>
  rows.length ? (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>{head.map(h => <th key={h}>{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((c, j) => <td key={j}>{c}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <div className="empty-state">{emptyText}</div>
  );

function KpiCard({ icon, tone = 'blue', title, value, foot, hint, spark = true }) {
  return (
    <article className="kpi-card" title={hint}>
      <div className="kpi-top">
        <span className={`kpi-icon kpi-icon-${tone}`}>
          <Icon name={icon} size={18} />
        </span>
        <span className="kpi-label">{title}</span>
      </div>
      <div className="kpi-value tabular">{value}</div>
      {foot && <div className="kpi-foot">{foot}</div>}
      {spark && <SparkWave tone={tone} />}
    </article>
  );
}

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good Morning';
  if (hour < 17) return 'Good Afternoon';
  return 'Good Evening';
}

function initials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'MG';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

const NAV_ITEMS = [
  { id: 'Dashboard', label: 'Dashboard', icon: 'dashboard' },
  { id: 'Analytics', label: 'Analytics', icon: 'analytics' },
  { id: 'Transactions', label: 'Transactions', icon: 'transactions' },
  { id: 'Reconciliation', label: 'Reconciliation', icon: 'reconciliation' },
  { id: 'Rewards', label: 'Rewards', icon: 'rewards' },
  { id: 'Paytm console', label: 'Paytm console', icon: 'console' },
];

const PERIODS = [
  [1, 'Today'],
  [7, 'Last 7 days'],
  [30, 'Last 30 days'],
];

function App() {
  const [page, setPage] = useState('Dashboard');
  const [m, setM] = useState('m1');
  const [days, setDays] = useState(7);
  const [v, setV] = useState(0);
  const [tx, setTx] = useState(null);
  const [msg, setMsg] = useState({ text: '', error: false });
  const [navOpen, setNavOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(() => new Date());
  const [f, setF] = useState({
    search: '',
    status: '',
    method: '',
    settlement: '',
    from: '',
    to: '',
    page: 1,
    category: '',
  });

  const notifRef = useRef(null);
  const q = `merchant=${m}`;
  const qs = new URLSearchParams({
    merchant: m,
    search: f.search,
    status: f.status,
    method: f.method,
    settlement: f.settlement,
    from: f.from,
    to: f.to,
    page: f.page,
  }).toString();

  useEffect(() => {
    const onDocClick = e => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const refresh = () => {
    setV(x => x + 1);
    setLastUpdated(new Date());
  };

  const act = async (url, body, method = 'PATCH') => {
    try {
      await api(url, { method, body });
      setMsg({ text: 'Saved in the active database.', error: false });
      refresh();
      return true;
    } catch (e) {
      setMsg({ text: e.message, error: true });
      return false;
    }
  };

  const go = p => {
    setPage(p);
    setTx(null);
    setMsg({ text: '', error: false });
    setNavOpen(false);
    setNotifOpen(false);
  };

  const healthState = useApi('/health', v);
  const merchantsState = useApi('/merchants', v);
  const notifState = useApi(`/notifications?${q}`, v);

  const merchants = merchantsState.data || [];
  const currentMerchant = merchants.find(x => x.id === m);
  const highNotifs = notifState.data || [];

  const Recs = ({ items }) =>
    items.length ? (
      <div className="rec-list">
        {items.map(r => {
          const prio = String(r.priority || 'Low').toLowerCase();
          const dotClass = prio === 'high' ? 'high' : prio === 'medium' ? 'medium' : 'low';
          const ico = prio === 'high' ? 'alertCircle' : prio === 'medium' ? 'alertTriangle' : 'info';
          return (
            <div className="rec-item" key={r.id}>
              <div className="rec-top">
                <div className="rec-title-row">
                  <span className={`rec-dot-icon rec-dot-${dotClass}`}>
                    <Icon name={ico} size={15} />
                  </span>
                  <h3 className="rec-title">{r.title}</h3>
                </div>
                <StatusPill status={r.priority} />
              </div>
              <p className="rec-copy">{r.evidence} {r.why}</p>
              <p className="rec-next"><strong>Next:</strong> {r.action}</p>
              <div className="rec-actions">
                <button type="button" className="btn btn-sm btn-primary" onClick={() => go(r.page)}>
                  Open {r.page.toLowerCase()}
                </button>
                {['acknowledged', 'completed', 'dismissed'].map(s => (
                  <button
                    type="button"
                    key={s}
                    className="btn btn-sm btn-secondary"
                    disabled={r.status === s}
                    onClick={() => act(`/recommendations/${r.id}?${q}`, { status: s })}
                  >
                    {{ acknowledged: 'Acknowledge', completed: 'Complete', dismissed: 'Dismiss' }[s]}
                  </button>
                ))}
                <span className="rec-status-tag">Status: {r.status}</span>
              </div>
            </div>
          );
        })}
      </div>
    ) : (
      <div className="empty-state">No suggestions right now. Everything looks steady.</div>
    );

  const txHead = ['Reference', 'Time', 'Method', 'Amount', 'Payment', 'Settlement', 'Follow-up'];
  const txRows = list =>
    list.map(t => [
      <button type="button" className="ref-btn" onClick={() => setTx(t)}>{t.ref}</button>,
      when(t.created_at),
      <span className="method-chip">{t.method}</span>,
      <strong className="tabular">{rs(t.amount_paise)}</strong>,
      <StatusPill status={t.status} refunded={t.refund_paise > 0} />,
      <StatusPill status={t.settlement_status} />,
      <StatusPill status={t.review} />,
    ]);

  const sel = (k, all, opts) => (
    <select
      aria-label={all}
      className="select-glass"
      value={f[k]}
      onChange={e => setF({ ...f, [k]: e.target.value, page: 1 })}
    >
      <option value="">{all}</option>
      {opts.map(o => <option key={o} value={o}>{label(o)}</option>)}
    </select>
  );

  const methodRows = list =>
    list.map(x => [
      <span className="method-chip">{x.method}</span>,
      <span className="tabular">{x.count}</span>,
      <strong className="tabular">{rs(x.value)}</strong>,
      <div className="rate-bar-wrap">
        <div className="rate-bar-track">
          <div className="rate-bar-fill" style={{ width: `${Math.min(100, x.successRate)}%` }} />
        </div>
        <span className="tabular">{x.successRate}%</span>
      </div>,
      <span className="tabular">{x.failureRate}%</span>,
      <span className="tabular">{x.previousSuccessRate}%</span>,
    ]);

  const hasTxFilters = Boolean(f.search || f.status || f.method || f.settlement || f.from || f.to);

  const periodLabel = PERIODS.find(([d]) => d === days)?.[1]?.toLowerCase() || 'last 7 days';
  const updatedTimeStr = lastUpdated.toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'Asia/Kolkata',
  });

  return (
    <div className="app-shell">
      <div
        className={`sidebar-backdrop ${navOpen ? 'open' : ''}`}
        onClick={() => setNavOpen(false)}
        aria-hidden="true"
      />

      <aside className={`sidebar ${navOpen ? 'open' : ''}`} aria-label="Primary navigation">
        <div className="sidebar-brand">
          <PaytmLogo />
          <button
            type="button"
            className="sidebar-close-btn"
            onClick={() => setNavOpen(false)}
            aria-label="Close navigation"
          >
            <Icon name="close" size={17} />
          </button>
        </div>

        <nav className="sidebar-nav">
          {NAV_ITEMS.map(item => (
            <button
              type="button"
              key={item.id}
              className={`sidebar-item ${page === item.id ? 'active' : ''}`}
              onClick={() => go(item.id)}
            >
              <span className="sidebar-item-icon">
                <Icon name={item.icon} size={16} />
              </span>
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-promo">
          <div className="sidebar-promo-badge">
            <Icon name="trendUp" size={18} />
          </div>
          <h3>Grow Your Business with Paytm</h3>
          <p>Compare payment methods, peak counter hours, and merchant health.</p>
          <button type="button" className="sidebar-promo-btn" onClick={() => go('Analytics')}>
            <span>Explore Insights</span>
            <Icon name="arrowRight" size={14} />
          </button>
        </div>
      </aside>

      <div className="workspace">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setNavOpen(true)}
              aria-label="Open navigation menu"
            >
              <Icon name="menu" size={19} />
            </button>
            <div className="brand-title-group">
              <BrandBadge size={38} />
              <div>
                <h1>Merchant Growth Hub</h1>
                <p className="brand-subtitle">Track &bull; Analyse &bull; Grow</p>
              </div>
            </div>
          </div>

          <div className="topbar-right">
            {healthState.data && (
              <span className="mode-pill">
                <span className="live-dot" aria-hidden="true" />
                {healthState.data.mode === 'offline' ? 'Local Offline Demo Mode' : 'Supabase Cloud Mode'}
              </span>
            )}

            <div className="merchant-picker">
              <span className="merchant-picker-icon" aria-hidden="true">
                <Icon name="store" size={15} />
              </span>
              <select
                className="merchant-select"
                aria-label="Merchant (demo selector, not a login)"
                value={m}
                onChange={e => {
                  setM(e.target.value);
                  setTx(null);
                  setNotifOpen(false);
                }}
              >
                {merchants.length ? (
                  merchants.map(x => <option key={x.id} value={x.id}>{x.name}</option>)
                ) : (
                  <option value={m}>Loading merchants…</option>
                )}
              </select>
            </div>

            <div className="notif-wrap" ref={notifRef}>
              <button
                type="button"
                className="notif-btn"
                aria-label="High priority alerts"
                aria-expanded={notifOpen}
                onClick={() => setNotifOpen(o => !o)}
              >
                <Icon name="bell" size={18} />
                {highNotifs.length > 0 && <span className="notif-badge">{highNotifs.length}</span>}
              </button>

              {notifOpen && (
                <div className="notif-popover" role="region" aria-label="Notifications">
                  <div className="notif-popover-head">
                    <strong>High-Priority Alerts ({highNotifs.length})</strong>
                    <button type="button" className="link-btn" onClick={() => setNotifOpen(false)}>
                      Close
                    </button>
                  </div>
                  {highNotifs.length ? (
                    <div className="notif-list">
                      {highNotifs.map(n => (
                        <div className="notif-item" key={n.id}>
                          <div className="notif-item-title">{n.title}</div>
                          <p className="notif-item-desc">{n.evidence}</p>
                          <div className="notif-item-actions">
                            <button type="button" className="btn btn-sm btn-primary" onClick={() => go(n.page)}>
                              Open {n.page.toLowerCase()}
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-secondary"
                              onClick={() => act(`/notifications/${n.id}?${q}`, { status: 'acknowledged' })}
                            >
                              Acknowledge
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="note">No open high-priority alerts right now.</p>
                  )}
                </div>
              )}
            </div>

            <span className="avatar-pill" title={currentMerchant?.name || 'Merchant'}>
              {initials(currentMerchant?.name)}
            </span>
          </div>
        </header>

        <div className="subbar">
          {['Dashboard', 'Analytics'].includes(page) ? (
            <div className="pill-tabs" role="group" aria-label="Time period">
              {PERIODS.map(([d, l]) => (
                <button
                  type="button"
                  key={d}
                  className={`pill-tab ${d === days ? 'on' : ''}`}
                  onClick={() => setDays(d)}
                >
                  {l}
                </button>
              ))}
            </div>
          ) : (
            <div className="pill-tabs" aria-label="Quick page switcher">
              {NAV_ITEMS.map(item => (
                <button
                  type="button"
                  key={item.id}
                  className={`pill-tab ${page === item.id ? 'on' : ''}`}
                  onClick={() => go(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}

          <div className="subbar-meta">
            <span className="updated-chip">
              <span className="live-dot" aria-hidden="true" />
              Last updated: {updatedTimeStr} IST
            </span>
            <button type="button" className="refresh-btn" onClick={refresh} aria-label="Refresh data" title="Refresh data">
              <Icon name="refresh" size={15} />
            </button>
          </div>
        </div>

        <main className="main-content">
          <div role="status" aria-live="polite">
            {msg.text && (
              <div className={`toast-banner ${msg.error ? 'error' : ''}`}>
                <span>{msg.text}</span>
                <button
                  type="button"
                  className="toast-close"
                  aria-label="Dismiss message"
                  onClick={() => setMsg({ text: '', error: false })}
                >
                  <Icon name="close" size={14} />
                </button>
              </div>
            )}
          </div>

          {tx && (
            <DetailModal
              key={tx.id}
              t={tx}
              rs={rs}
              when={when}
              label={label}
              act={(path, body) => act(`${path}?${q}`, body)}
              onClose={() => setTx(null)}
            />
          )}

          {page === 'Dashboard' && (
            <Load url={`/dashboard?${q}&days=${days}`} v={v}>
              {d => {
                const up = d.change !== null && d.change >= 0;
                const onTrack = d.health.score >= 75 && (d.change === null || d.change >= 0);
                const healthGrade = d.health.score >= 80 ? 'Good' : d.health.score >= 60 ? 'Fair' : 'Needs Attention';
                const healthPill = d.health.score >= 80 ? 'resolved' : d.health.score >= 60 ? 'pending' : 'failed';

                return (
                  <>
                    <section className="greeting-banner">
                      <div className="greeting-left">
                        <div className="greeting-icon" aria-hidden="true">👋</div>
                        <div>
                          <h2>{getGreeting()}, {d.merchant?.name || 'Merchant'}!</h2>
                          <p>Here&apos;s your business summary for {periodLabel === 'today' ? 'today' : `the ${periodLabel}`}.</p>
                        </div>
                      </div>
                      <svg className="greeting-art" width="160" height="52" viewBox="0 0 160 52" fill="none" aria-hidden="true">
                        <rect x="8" y="34" width="12" height="14" rx="4" fill="#00B9F1" fillOpacity="0.22" />
                        <rect x="28" y="26" width="12" height="22" rx="4" fill="#00B9F1" fillOpacity="0.34" />
                        <rect x="48" y="30" width="12" height="18" rx="4" fill="#0077D6" fillOpacity="0.28" />
                        <rect x="68" y="18" width="12" height="30" rx="4" fill="#0077D6" fillOpacity="0.4" />
                        <rect x="88" y="22" width="12" height="26" rx="4" fill="#002E6E" fillOpacity="0.25" />
                        <rect x="108" y="12" width="12" height="36" rx="4" fill="#00B9F1" fillOpacity="0.52" />
                        <path d="M12 32L52 19L86 24L138 6" stroke="#0077D6" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                        <path d="M129 5H140V16" stroke="#0077D6" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </section>

                    <div className="kpi-grid">
                      <KpiCard
                        icon="rupee"
                        tone="blue"
                        title="Sales after refunds"
                        value={rs(d.net)}
                        foot={
                          d.change === null ? (
                            <span className="delta-muted">No previous period data</span>
                          ) : (
                            <span className={up ? 'delta-up' : 'delta-down'}>
                              {up ? '↑' : '↓'} {Math.abs(d.change)}% vs previous period
                            </span>
                          )
                        }
                      />
                      <KpiCard
                        icon="checkCircle"
                        tone="green"
                        title="Successful payments"
                        value={d.success}
                        foot={<span className="delta-muted">Avg payment {rs(d.average)}</span>}
                      />
                      <KpiCard
                        icon="alertCircle"
                        tone="crimson"
                        title="Failed payments"
                        value={d.failed}
                        foot={
                          d.failed === 0 ? (
                            <span className="delta-up">All good!</span>
                          ) : (
                            <span className="delta-down">{d.failureRate}% failure rate</span>
                          )
                        }
                      />
                      <KpiCard
                        icon="clock"
                        tone="amber"
                        title="Pending payments"
                        value={d.pending}
                        foot={
                          d.pending > 0 ? (
                            <span className="delta-warn">Requires attention</span>
                          ) : (
                            <span className="delta-muted">No pending payments</span>
                          )
                        }
                      />
                    </div>

                    <div className="bento-mid">
                      <section className="glass-card">
                        <div className="card-head">
                          <div className="card-title-wrap">
                            <span className="card-icon-badge"><Icon name="analytics" size={17} /></span>
                            <div>
                              <h2 className="card-title">Sales (₹)</h2>
                              <p className="card-subtitle">Collections &amp; settlement snapshot</p>
                            </div>
                          </div>
                          <select
                            aria-label="Sales period"
                            className="select-glass"
                            value={days}
                            onChange={e => setDays(Number(e.target.value))}
                          >
                            {PERIODS.map(([val, lbl]) => <option key={val} value={val}>{lbl}</option>)}
                          </select>
                        </div>

                        <div className="sales-body">
                          <div className="sales-metrics-col">
                            <div className="sales-stat-box" title="Recorded settlements for payments in this period">
                              <span>Settled</span>
                              <strong className="tabular">{rs(d.settled)}</strong>
                              <small>Recorded settlements</small>
                            </div>
                            <div className="sales-stat-box" title="Successful, but no settlement record">
                              <span>Unsettled</span>
                              <strong className="tabular">{rs(d.unsettled)}</strong>
                              <small>Awaiting settlement</small>
                            </div>
                            <div className="sales-stat-box">
                              <span>Average payment</span>
                              <strong className="tabular">{rs(d.average)}</strong>
                              <small>Per successful order</small>
                            </div>
                          </div>
                          <div className="sales-chart-col">
                            <SalesBarChart data={d.trend} x="label" y="sales" height={235} />
                          </div>
                        </div>
                      </section>

                      <section className="glass-card">
                        <div className="card-head">
                          <div className="card-title-wrap">
                            <span className="card-icon-badge"><Icon name="bell" size={17} /></span>
                            <div>
                              <h2 className="card-title">What needs attention</h2>
                              <p className="card-subtitle">Actionable alerts &amp; suggestions</p>
                            </div>
                          </div>
                          <button type="button" className="link-btn" onClick={() => go('Reconciliation')}>
                            Reconcile <Icon name="arrowRight" size={14} />
                          </button>
                        </div>
                        <Recs items={d.recommendations} />
                      </section>

                      <div className="spotlight-stack">
                        <section className="hero-track-card">
                          <svg className="hero-track-art" width="76" height="68" viewBox="0 0 76 68" fill="none" aria-hidden="true">
                            <rect x="8" y="42" width="10" height="18" rx="3" fill="#00B9F1" fillOpacity="0.4" />
                            <rect x="24" y="32" width="10" height="28" rx="3" fill="#00B9F1" fillOpacity="0.6" />
                            <rect x="40" y="22" width="10" height="38" rx="3" fill="#00B9F1" fillOpacity="0.8" />
                            <rect x="56" y="10" width="10" height="50" rx="3" fill="#5CE1FF" />
                            <path d="M8 34L28 22L44 26L66 8" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
                          </svg>
                          <div>
                            <h3>{onTrack ? 'Your Business is on Track!' : 'Priority Review Recommended'}</h3>
                            <p>
                              {d.change === null
                                ? `Health score is ${d.health.score}/100 with ${d.success} successful payments.`
                                : `Sales are ${d.change >= 0 ? 'up' : 'down'} ${Math.abs(d.change)}% compared to the previous period.`}
                            </p>
                          </div>
                          <button type="button" className="hero-cta-btn" onClick={() => go('Analytics')}>
                            <span>View Detailed Insights</span>
                            <Icon name="arrowRight" size={15} />
                          </button>
                        </section>

                        <section className="glass-card">
                          <div className="card-head">
                            <div className="card-title-wrap">
                              <span className="card-icon-badge"><Icon name="bolt" size={16} /></span>
                              <h2 className="card-title">Quick Actions</h2>
                            </div>
                          </div>
                          <div className="quick-actions-grid">
                            <a className="quick-action-btn" href={`/api/reports/transactions.csv?${qs}`}>
                              <span className="quick-action-ico"><Icon name="download" size={16} /></span>
                              <span>Export CSV</span>
                            </a>
                            <button type="button" className="quick-action-btn" onClick={() => go('Reconciliation')}>
                              <span className="quick-action-ico"><Icon name="reconciliation" size={16} /></span>
                              <span>Reconcile</span>
                            </button>
                            <button type="button" className="quick-action-btn" onClick={() => go('Rewards')}>
                              <span className="quick-action-ico"><Icon name="rewards" size={16} /></span>
                              <span>Rewards</span>
                            </button>
                            <button type="button" className="quick-action-btn" onClick={() => go('Paytm console')}>
                              <span className="quick-action-ico"><Icon name="console" size={16} /></span>
                              <span>Console</span>
                            </button>
                          </div>
                        </section>
                      </div>
                    </div>

                    <div className="bento-bot">
                      <div className="stack-col">
                        <section className="glass-card">
                          <div className="card-head">
                            <div className="card-title-wrap">
                              <span className="card-icon-badge"><Icon name="transactions" size={17} /></span>
                              <div>
                                <h2 className="card-title">Payment methods</h2>
                                <p className="card-subtitle">Attempts, volume, and conversion reliability</p>
                              </div>
                            </div>
                          </div>
                          <Table
                            head={['Method', 'Attempts', 'Value', 'Success', 'Failure', 'Success before']}
                            rows={methodRows(d.methods)}
                          />
                        </section>

                        <section className="glass-card">
                          <div className="card-head">
                            <div className="card-title-wrap">
                              <span className="card-icon-badge"><Icon name="reconciliation" size={17} /></span>
                              <div>
                                <h2 className="card-title">Recent Transactions</h2>
                                <p className="card-subtitle">Select any reference to inspect settlement details</p>
                              </div>
                            </div>
                            <button type="button" className="link-btn" onClick={() => go('Transactions')}>
                              View All Transactions <Icon name="arrowRight" size={14} />
                            </button>
                          </div>
                          <Load url={`/transactions?${q}&page=1`} v={v}>
                            {txPage => (
                              <Table
                                head={txHead}
                                rows={txRows(txPage.items.slice(0, 5))}
                                emptyText="No recent transactions."
                              />
                            )}
                          </Load>
                        </section>
                      </div>

                      <section className="glass-card">
                        <div className="card-head">
                          <div className="card-title-wrap">
                            <span className="card-icon-badge"><Icon name="heartPulse" size={17} /></span>
                            <div>
                              <h2 className="card-title">Business Health Score</h2>
                              <p className="card-subtitle">Transparent 100-point operational rating</p>
                            </div>
                          </div>
                        </div>
                        <div className="health-card-body">
                          <HealthRing score={d.health.score} />
                          <div className="health-details">
                            <div className="health-grade-row">
                              <StatusPill status={healthPill} />
                              <span className="note" style={{ margin: 0 }}>{healthGrade} ({d.health.open} open issues)</span>
                            </div>
                            <ul className="health-parts-list">
                              {Object.entries(d.health.parts).map(([k, x]) => (
                                <li className="health-part-row" key={k}>
                                  <span className="health-part-name">
                                    <Icon name={x > 0 ? 'alertTriangle' : 'checkCircle'} size={14} />
                                    {k}
                                  </span>
                                  <span className="health-part-val">-{x}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                        <p className="note">
                          Health score starts at 100 and subtracts: {Object.entries(d.health.parts).map(([k, x]) => `${k} ${x}`).join(', ')}.
                        </p>
                      </section>
                    </div>
                  </>
                );
              }}
            </Load>
          )}

          {page === 'Analytics' && (
            <Load url={`/dashboard?${q}&days=${days}`} v={v}>
              {d => {
                const up = d.change !== null && d.change >= 0;
                return (
                  <>
                    <div className="kpi-grid">
                      <KpiCard
                        icon="rupee"
                        tone="blue"
                        title="Sales after refunds"
                        value={rs(d.net)}
                        foot={
                          d.change === null ? (
                            <span className="delta-muted">No previous period</span>
                          ) : (
                            <span className={up ? 'delta-up' : 'delta-down'}>
                              {up ? '↑' : '↓'} {Math.abs(d.change)}% vs previous period
                            </span>
                          )
                        }
                      />
                      <KpiCard
                        icon="checkCircle"
                        tone="green"
                        title="Success rate"
                        value={`${d.successRate}%`}
                        foot={<span className="delta-muted">Previously {d.previous.successRate}%</span>}
                      />
                      <KpiCard
                        icon="clock"
                        tone="amber"
                        title="Busiest hour"
                        value={d.peakHour || 'No data'}
                        foot={<span className="delta-muted">{d.success} successful payments</span>}
                      />
                      <KpiCard
                        icon="heartPulse"
                        tone="blue"
                        title="Business health"
                        value={`${d.health.score}/100`}
                        foot={<span className="delta-muted">Avg payment {rs(d.average)}</span>}
                      />
                    </div>

                    <div className="bento-two">
                      <section className="glass-card">
                        <div className="card-head">
                          <div className="card-title-wrap">
                            <span className="card-icon-badge"><Icon name="analytics" size={17} /></span>
                            <div>
                              <h2 className="card-title">Sales (₹)</h2>
                              <p className="card-subtitle">Net collections over {periodLabel}</p>
                            </div>
                          </div>
                        </div>
                        <SalesBarChart data={d.trend} x="label" y="sales" height={250} />
                      </section>

                      <section className="glass-card">
                        <div className="card-head">
                          <div className="card-title-wrap">
                            <span className="card-icon-badge"><Icon name="trendUp" size={17} /></span>
                            <div>
                              <h2 className="card-title">Successful payments by weekday</h2>
                              <p className="card-subtitle">
                                Busiest hour: {d.peakHour || 'no data'}. Success rate {d.successRate}%, previously {d.previous.successRate}%.
                              </p>
                            </div>
                          </div>
                        </div>
                        <WeekdayBarChart data={d.weekdays} x="day" y="count" height={250} />
                      </section>
                    </div>

                    <div className="bento-two">
                      <section className="glass-card">
                        <div className="card-head">
                          <div className="card-title-wrap">
                            <span className="card-icon-badge"><Icon name="transactions" size={17} /></span>
                            <div>
                              <h2 className="card-title">Payment methods</h2>
                              <p className="card-subtitle">Current period vs previous success rate</p>
                            </div>
                          </div>
                        </div>
                        <Table
                          head={['Method', 'Attempts', 'Value', 'Success', 'Failure', 'Success before']}
                          rows={methodRows(d.methods)}
                        />
                      </section>

                      <Load url={`/analytics/payment-health?${q}`} v={v}>
                        {ph => (
                          <section className="glass-card">
                            <div className="card-head">
                              <div className="card-title-wrap">
                                <span className="card-icon-badge"><Icon name="heartPulse" size={17} /></span>
                                <div>
                                  <h2 className="card-title">Payment health &amp; duplicate scan</h2>
                                  <p className="card-subtitle">Rapid repeat payment checks (2-minute window)</p>
                                </div>
                              </div>
                              <StatusPill status={ph.possibleDuplicates.length ? 'warning' : 'success'} />
                            </div>
                            <div className="mini-grid-3">
                              <div className="mini-stat">
                                <span>Health score</span>
                                <b>{ph.health.score}/100</b>
                              </div>
                              <div className="mini-stat">
                                <span>Open issues</span>
                                <b>{ph.health.open}</b>
                              </div>
                              <div className="mini-stat">
                                <span>Possible duplicates</span>
                                <b>{ph.possibleDuplicates.length}</b>
                              </div>
                            </div>
                            {ph.possibleDuplicates.length ? (
                              <p className="note">Flagged references: {ph.possibleDuplicates.join(', ')}</p>
                            ) : (
                              <p className="note">No potential duplicate customer charges detected in the current history.</p>
                            )}
                          </section>
                        )}
                      </Load>
                    </div>
                  </>
                );
              }}
            </Load>
          )}

          {page === 'Transactions' && (
            <section className="glass-card">
              <div className="card-head">
                <div className="card-title-wrap">
                  <span className="card-icon-badge"><Icon name="transactions" size={17} /></span>
                  <div>
                    <h2 className="card-title">Transactions Ledger</h2>
                    <p className="card-subtitle">Filter by payment status, mode, settlement state, or date range</p>
                  </div>
                </div>
                <a className="btn btn-primary" href={`/api/reports/transactions.csv?${qs}`}>
                  <Icon name="download" size={15} />
                  <span>Export CSV</span>
                </a>
              </div>

              <div className="filter-bar">
                <div className="search-field">
                  <Icon name="search" size={16} />
                  <input
                    aria-label="Search"
                    className="input-glass"
                    placeholder="Search reference or ID"
                    value={f.search}
                    onChange={e => setF({ ...f, search: e.target.value, page: 1 })}
                  />
                </div>
                {sel('status', 'All payments', ['success', 'failed', 'pending', 'refunded'])}
                {sel('method', 'All methods', ['UPI', 'Card', 'Wallet'])}
                {sel('settlement', 'All settlements', ['reconciled', 'pending', 'overdue', 'mismatch', 'duplicate', 'missing_ref', 'not_due'])}
                {['from', 'to'].map(k => (
                  <label className="date-field" key={k}>
                    <span>{k}</span>
                    <input
                      type="date"
                      className="input-glass"
                      value={f[k]}
                      onChange={e => setF({ ...f, [k]: e.target.value, page: 1 })}
                    />
                  </label>
                ))}
                {hasTxFilters && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setF({ ...f, search: '', status: '', method: '', settlement: '', from: '', to: '', page: 1 })}
                  >
                    Clear filters
                  </button>
                )}
              </div>

              <Load url={`/transactions?${qs}`} v={v}>
                {d => (
                  <>
                    <Table head={txHead} rows={txRows(d.items)} />
                    <div className="pagination-bar">
                      <span className="pagination-info">{d.total} results, page {d.page} of {d.pages}</span>
                      <div className="pagination-btns">
                        <button
                          type="button"
                          className="btn btn-secondary"
                          disabled={d.page <= 1}
                          onClick={() => setF({ ...f, page: f.page - 1 })}
                        >
                          Previous
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          disabled={d.page >= d.pages}
                          onClick={() => setF({ ...f, page: f.page + 1 })}
                        >
                          Next
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </Load>
            </section>
          )}

          {page === 'Reconciliation' && (
            <>
              <Load url={`/reconciliation/summary?${q}`} v={v}>
                {s => (
                  <>
                    <div className="kpi-grid">
                      <KpiCard icon="rupee" tone="blue" title="Gross collections" value={rs(s.gross)} />
                      <KpiCard icon="alertCircle" tone="crimson" title="Refunds" value={rs(s.refunds)} />
                      <KpiCard icon="checkCircle" tone="green" title="Net collections" value={rs(s.net)} />
                      <KpiCard icon="transactions" tone="amber" title="Fees" value={rs(s.fees)} />
                    </div>
                    <div className="kpi-grid kpi-grid-3">
                      <KpiCard icon="analytics" tone="blue" title="Expected settlement" value={rs(s.expected)} spark={false} />
                      <KpiCard icon="checkCircle" tone="green" title="Recorded settlement" value={rs(s.settled)} spark={false} />
                      <KpiCard icon="clock" tone="amber" title="Awaiting settlement" value={rs(s.unsettled)} spark={false} />
                    </div>
                  </>
                )}
              </Load>

              <Load url={`/reconciliation/issues?${q}`} v={v}>
                {d => (
                  <section className="glass-card">
                    <div className="card-head">
                      <div className="card-title-wrap">
                        <span className="card-icon-badge"><Icon name="reconciliation" size={17} /></span>
                        <div>
                          <h2 className="card-title">Items to check (select a reference)</h2>
                          <p className="card-subtitle">Inspect why a settlement differs, log notes, or track support cases</p>
                        </div>
                      </div>
                      <StatusPill status={d.length ? 'warning' : 'success'} />
                    </div>
                    <Table head={txHead} rows={txRows(d)} emptyText="All settlements are reconciled or not yet due." />
                  </section>
                )}
              </Load>
            </>
          )}

          {page === 'Rewards' && (
            <Load url={`/engagement?${q}`} v={v}>
              {d => (
                <div className="stack-col">
                  <section className="glass-card">
                    <div className="card-head">
                      <div className="card-title-wrap">
                        <span className="card-icon-badge"><Icon name="rewards" size={17} /></span>
                        <div>
                          <h2 className="card-title">Demo milestones</h2>
                          <p className="card-subtitle">Track operational consistency &amp; issue resolution progress</p>
                        </div>
                      </div>
                    </div>
                    <div className="milestones-grid">
                      {d.milestones.map(x => {
                        const pct = Math.min(100, Math.round((x.value / (x.target || 1)) * 100));
                        return (
                          <div className={`milestone-card ${x.done ? 'done' : ''}`} key={x.title}>
                            <div className="milestone-head">
                              <h3 className="milestone-title">{x.title}</h3>
                              <StatusPill status={x.done ? 'completed' : 'pending'} />
                            </div>
                            <div className="progress-track" role="progressbar" aria-valuenow={x.value} aria-valuemin={0} aria-valuemax={x.target}>
                              <div className="progress-fill" style={{ width: `${pct}%` }} />
                            </div>
                            <div className="milestone-meta">
                              <span className="tabular">{x.value}/{x.target}</span>
                              <span>{x.done ? x.reward : 'Not yet'}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    <p className="note">Hypothetical badges with no money value.</p>
                  </section>

                  <section className="glass-card">
                    <div className="card-head">
                      <div className="card-title-wrap">
                        <span className="card-icon-badge"><Icon name="clock" size={17} /></span>
                        <div>
                          <h2 className="card-title">Your activity</h2>
                          <p className="card-subtitle">Saved follow-ups on settlement issues and recommendations</p>
                        </div>
                      </div>
                    </div>
                    <Table
                      head={['Item', 'Status', 'Note', 'When']}
                      rows={d.history.map(h => [
                        <strong>{h.key}</strong>,
                        <StatusPill status={h.status} />,
                        h.note || '—',
                        when(h.updated_at),
                      ])}
                      emptyText="No follow-up actions recorded yet."
                    />
                  </section>
                </div>
              )}
            </Load>
          )}

          {page === 'Paytm console' && (
            <>
              <section className="glass-card" style={{ marginBottom: 18 }}>
                <div className="card-head" style={{ marginBottom: 0 }}>
                  <div className="card-title-wrap">
                    <span className="card-icon-badge"><Icon name="console" size={17} /></span>
                    <div>
                      <h2 className="card-title">Paytm Merchant Growth Console</h2>
                      <p className="card-subtitle">Portfolio retention, engagement, and merchant intervention queue</p>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                    <select
                      aria-label="Category"
                      className="select-glass"
                      value={f.category || ''}
                      onChange={e => setF({ ...f, category: e.target.value })}
                    >
                      <option value="">All categories</option>
                      {['Grocery', 'Food', 'Apparel'].map(c => <option key={c}>{c}</option>)}
                    </select>
                    <button
                      type="button"
                      className="btn btn-danger-outline"
                      onClick={() => confirm('Reset all demo data in the active database?') && act('/demo/reset', { confirm: 'RESET' }, 'POST')}
                    >
                      Reset demo data
                    </button>
                  </div>
                </div>
              </section>

              <Load url={`/growth/overview?category=${f.category || ''}`} v={v}>
                {d => (
                  <>
                    <div className="kpi-grid kpi-grid-5">
                      <KpiCard icon="store" tone="blue" title="Merchants" value={d.total} spark={false} />
                      <KpiCard
                        icon="checkCircle"
                        tone="green"
                        title="Active (7 days)"
                        value={d.active}
                        hint="At least one successful payment"
                        foot={<span className="delta-muted">At least 1 payment</span>}
                        spark={false}
                      />
                      <KpiCard
                        icon="trendUp"
                        tone="blue"
                        title="Retained"
                        value={d.retained}
                        hint="Active this week and last week"
                        foot={<span className="delta-muted">Active both weeks</span>}
                        spark={false}
                      />
                      <KpiCard
                        icon="sparkles"
                        tone="green"
                        title="Acted on a suggestion or issue"
                        value={d.engaged}
                        spark={false}
                      />
                      <KpiCard
                        icon="alertTriangle"
                        tone="crimson"
                        title="May need support"
                        value={d.needsSupport}
                        hint="Health below 70 or payments down over 20%"
                        foot={<span className="delta-down">Health &lt; 70 or drop &gt; 20%</span>}
                        spark={false}
                      />
                    </div>

                    <section className="glass-card">
                      <div className="card-head">
                        <div className="card-title-wrap">
                          <span className="card-icon-badge"><Icon name="store" size={17} /></span>
                          <div>
                            <h2 className="card-title">Merchant Portfolio &amp; Interventions</h2>
                            <p className="card-subtitle">Click a merchant name to open their store dashboard</p>
                          </div>
                        </div>
                      </div>
                      <Table
                        head={['Merchant', 'Region', 'Success rate', 'Payments (was)', 'Open issues', 'Suggested intervention']}
                        rows={d.merchants.map(x => [
                          <button
                            type="button"
                            className="ref-btn"
                            onClick={() => {
                              setM(x.id);
                              go('Dashboard');
                            }}
                          >
                            {x.name}
                          </button>,
                          <span>{x.region} &bull; {x.category}</span>,
                          <div className="rate-bar-wrap">
                            <div className="rate-bar-track">
                              <div className="rate-bar-fill" style={{ width: `${Math.min(100, x.successRate)}%` }} />
                            </div>
                            <span className="tabular">{x.successRate}%</span>
                          </div>,
                          <span className="tabular">{x.payments} ({x.previousPayments})</span>,
                          <span className="tabular">{x.openIssues}</span>,
                          x.needsSupport ? (
                            <span className="pill pill-danger">Call to help with issues</span>
                          ) : (
                            <span className="pill pill-success">No action needed</span>
                          ),
                        ])}
                      />
                      <p className="note">Calculated from simulated data. A real deployment would measure these with consented, aggregated data.</p>
                    </section>
                  </>
                )}
              </Load>
            </>
          )}
        </main>
      </div>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
