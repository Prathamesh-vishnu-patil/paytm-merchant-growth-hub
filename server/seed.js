const DAY = 864e5;
export function seedData(now = Date.now()) {
    let s = 42; const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647;
    const merchants = [['m1', 'Sharma Kirana Store', 'Grocery', 'West'], ['m2', 'Chai Point Corner', 'Food', 'North'], ['m3', 'StyleKart Fashions', 'Apparel', 'South']].map(([id, name, category, region]) => ({ id, name, category, region }));
    const transactions = [], settlements = []; const today = Math.floor((now + 198e5) / DAY) * DAY - 198e5;
    for (const [mi, m] of merchants.entries()) for (let d = 45; d >= 0; d--) {
        const n = [14, 11, 6][mi] + Math.floor(rnd() * 6) - (mi === 2 && d < 7 ? 4 : 0);
        for (let i = 0; i < n; i++) {
            const hour = rnd() < .4 ? 18 + rnd() * 2 : 9 + rnd() * 12; let at = today - d * DAY + hour * 36e5;
            if (at > now) at = today + rnd() * (now - today);
            const method = ['UPI', 'UPI', 'UPI', 'Card', 'Wallet'][Math.floor(rnd() * 5)];
            const r = rnd(), status = r < (d < 3 && mi === 0 ? .16 : .05) ? 'failed' : (d < 1 && r > .93) ? 'pending' : 'success';
            const amount = (Math.floor(rnd() * [600, 200, 2500][mi]) + 20) * 100;
            const fee = method === 'UPI' ? 0 : Math.round(amount * (method === 'Card' ? 150 : 100) / 10000);
            const id = `${m.id}-${d}-${i}`, refund = status === 'success' && rnd() < .02 ? amount : 0;
            transactions.push({ id, merchant_id: m.id, ref: `DEMO${mi}${String(d).padStart(2, '0')}${String(i).padStart(3, '0')}`, amount_paise: amount, fee_paise: status === 'success' ? fee : 0, refund_paise: refund, method, status, created_at: new Date(at).toISOString() });
            const net = amount - refund - fee;
            if (status !== 'success' || d < 2 || net <= 0) continue;
            const k = d === 4 && i < 4 ? i : -1; // planted scenarios
            if (k === 0) continue;
            const row = { id: 's-' + id, merchant_id: m.id, txn_id: id, amount_paise: k === 1 ? net - 5000 : net, reference: k === 2 ? null : 'UTR-DEMO-' + id, settled_at: new Date(Math.min(at + DAY, now)).toISOString() };
            settlements.push(row); if (k === 3) settlements.push({ ...row, id: row.id + '-dup' });
        }
    }
    return { merchants, transactions, settlements };
}
export async function seed(db) { await db.clear(); const d = seedData(); for (const t of ['merchants', 'transactions', 'settlements']) await db.put(t, d[t]) }
