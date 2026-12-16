import { useEffect, useState } from 'react';
import { Icon } from './Icons.jsx';

export function StatusPill({ status, refunded }) {
  const s = String(status || '').toLowerCase();
  const tone =
    s === 'success' || s === 'reconciled' || s === 'resolved' || s === 'completed'
      ? 'success'
      : s === 'failed' || s === 'overdue' || s === 'mismatch' || s === 'escalated' || s === 'high'
        ? 'danger'
        : s === 'pending' || s === 'duplicate' || s === 'missing_ref' || s === 'medium' || s === 'reviewed'
          ? 'warning'
          : s === 'acknowledged' || s === 'low'
            ? 'info'
            : 'neutral';

  const text = status.replace('_', ' ') + (refunded ? ' (refunded)' : '');
  return <span className={`pill pill-${tone}`}>{text}</span>;
}

export function DetailModal({ t, rs, when, label, act, onClose }) {
  const [note, setNote] = useState(t.note || '');
  const [saving, setSaving] = useState(false);
  const [localErr, setLocalErr] = useState('');

  useEffect(() => {
    const onKey = e => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const save = async status => {
    setLocalErr('');
    setSaving(true);
    const ok = await act(`/reconciliation/issues/${t.id}`, { status, note });
    setSaving(false);
    if (ok) {
      onClose();
    } else if (status === 'resolved' && !note.trim()) {
      setLocalErr('Add a note saying how it was resolved.');
    }
  };

  return (
    <div className="modal-backdrop" role="presentation" onClick={e => e.target === e.currentTarget && onClose()}>
      <section className="detail-modal glass-card" role="dialog" aria-modal="true" aria-labelledby="detail-ref">
        <div className="detail-header">
          <div>
            <span className="detail-eyebrow">Transaction &amp; Reconciliation Record</span>
            <h2 id="detail-ref" className="detail-title">{t.ref}</h2>
            <p className="detail-meta">{t.method} &bull; {when(t.created_at)}</p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <Icon name="close" size={18} />
          </button>
        </div>

        <div className="detail-amount-strip">
          <div>
            <span className="detail-amount-label">Transaction Amount</span>
            <strong className="detail-amount-value">{rs(t.amount_paise)}</strong>
          </div>
          <div className="detail-badges">
            <div>
              <span className="badge-cap">Payment</span>
              <StatusPill status={t.status} refunded={t.refund_paise > 0} />
            </div>
            <div>
              <span className="badge-cap">Settlement</span>
              <StatusPill status={t.settlement_status} />
            </div>
          </div>
        </div>

        <div className="detail-breakdown">
          <div className="mini-stat">
            <span>Refund</span>
            <b>{rs(t.refund_paise)}</b>
          </div>
          <div className="mini-stat">
            <span>Fee</span>
            <b>{rs(t.fee_paise)}</b>
          </div>
          <div className="mini-stat">
            <span>Expected Settlement</span>
            <b>{rs(t.expected_paise)}</b>
          </div>
          <div className="mini-stat">
            <span>Recorded Settlement</span>
            <b>{rs(t.settled_paise)}</b>
          </div>
        </div>

        {t.why && (
          <div className="detail-explain">
            <div className="explain-block">
              <div className="explain-label">
                <Icon name="alertTriangle" size={16} />
                <span>Why this happened</span>
              </div>
              <p>{t.why}</p>
            </div>
            <div className="explain-block explain-next">
              <div className="explain-label">
                <Icon name="bolt" size={16} />
                <span>What to do</span>
              </div>
              <p>{t.next}</p>
            </div>

            <div className="detail-followup">
              <label className="followup-label" htmlFor="issue-note">Follow-up note</label>
              <input
                id="issue-note"
                aria-label="Note"
                className="input-glass"
                placeholder="Note (needed to resolve)"
                maxLength="300"
                value={note}
                onChange={e => setNote(e.target.value)}
              />
              {localErr && <p className="inline-error" role="alert">{localErr}</p>}
              <div className="detail-actions">
                <button type="button" className="btn btn-secondary" disabled={saving} onClick={() => save('reviewed')}>
                  Mark reviewed
                </button>
                <button type="button" className="btn btn-warning-soft" disabled={saving} onClick={() => save('escalated')}>
                  Open support case
                </button>
                <button type="button" className="btn btn-primary" disabled={saving} onClick={() => save('resolved')}>
                  Mark resolved
                </button>
              </div>
              <p className="note">
                Review status: <strong>{label(t.review)}</strong>. This tracks your follow-up; it never changes the amounts. Demo cases are not sent to Paytm.
              </p>
            </div>
          </div>
        )}

        <div className="detail-footer">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Close</button>
        </div>
      </section>
    </div>
  );
}
