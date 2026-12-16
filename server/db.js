import fs from 'node:fs';
export const TABLES = ['merchants', 'transactions', 'settlements', 'reviews'];
export async function openDb(mode, file = 'data/hub.db') {
  if (mode === 'supabase') {
    const { createClient } = await import('@supabase/supabase-js');
    const { SUPABASE_URL: u, SUPABASE_SECRET_KEY: k } = process.env;
    if (!u || !k) throw new Error('Set SUPABASE_URL and SUPABASE_SECRET_KEY in .env');
    const sb = createClient(u, k, { auth: { persistSession: false } });
    const ok = r => { if (r.error) throw new Error('Supabase: ' + r.error.message); return r.data };
    return {
      mode,
      async all(t, m) { let out = []; for (let i = 0; ; i += 1000) { let q = sb.from(t).select('*').order('id').range(i, i + 999); if (m) q = q.eq('merchant_id', m); const d = ok(await q); out.push(...d); if (d.length < 1000) return out } },
      async put(t, rows) { for (let i = 0; i < rows.length; i += 500)ok(await sb.from(t).upsert(rows.slice(i, i + 500))) },
      async clear() { for (const t of [...TABLES].reverse()) ok(await sb.from(t).delete().neq('id', '')) }
    };
  }
  if (mode !== 'offline') throw new Error("DB_MODE must be 'offline' or 'supabase'");
  const { DatabaseSync } = await import('node:sqlite');
  if (file !== ':memory:') fs.mkdirSync('data', { recursive: true });
  const db = new DatabaseSync(file);
  db.exec('pragma foreign_keys=on;' + fs.readFileSync(new URL('../supabase/schema.sql', import.meta.url), 'utf8').split('-- POSTGRES ONLY')[0]);
  return {
    mode,
    async all(t, m) { return db.prepare(`select * from ${t}${m ? ' where merchant_id=?' : ''}`).all(...(m ? [m] : [])).map(r => ({ ...r })) },
    async put(t, rows) {
      if (!rows.length) return; const c = Object.keys(rows[0]);
      const s = db.prepare(`insert into ${t}(${c}) values(${c.map(() => '?')}) on conflict(id) do update set ${c.map(x => x + '=excluded.' + x)}`);
      db.exec('begin'); try { for (const r of rows) s.run(...c.map(x => r[x])); db.exec('commit') } catch (e) { db.exec('rollback'); throw e }
    },
    async clear() { for (const t of [...TABLES].reverse()) db.exec('delete from ' + t) }
  };
}
