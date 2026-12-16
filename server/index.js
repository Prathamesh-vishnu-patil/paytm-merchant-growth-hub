import express from 'express';
import { openDb } from './db.js';
import { seed } from './seed.js';
import { createApp } from './app.js';
try {
    const db = await openDb(process.env.DB_MODE || 'offline');
    if (process.argv.includes('--seed')) { await seed(db); console.log('Seeded ' + db.mode); process.exit(0) }
    const empty = !(await db.all('merchants')).length;
    if (empty && db.mode === 'offline') await seed(db);
    const app = createApp(db);
    if (process.argv.includes('--prod')) app.use(express.static('dist'));
    else { const { createServer } = await import('vite'); app.use((await createServer({ server: { middlewareMode: true } })).middlewares) }
    const port = process.env.PORT || 3001;
    app.listen(port, '127.0.0.1', () => console.log(`${db.mode} mode: http://localhost:${port}`));
} catch (e) { console.error('Startup failed: ' + e.message); process.exit(1) }
