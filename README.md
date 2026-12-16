# Paytm Merchant Growth Hub
Independent hackathon prototype. Not an official Paytm app, no Paytm systems, all data simulated.

## Run on Windows

### Prerequisites

- Windows 10 or Windows 11
- Node.js LTS 22.13 or newer
- npm, which is included with Node.js
- Internet access for the first dependency installation

### 1. Open the project

Open PowerShell and move to the project folder:

```powershell
cd "C:\Users\<username>\Downloads\newdemo\paytm-merchant-growth-hub"
```

Replace the example path with the actual location of this project.

### 2. Install dependencies

Run this once, or again after `package.json` changes:

```powershell
npm install
```

### 3. Start the offline demo

```powershell
npm run dev
```

Wait until the terminal shows `offline mode: http://localhost:3001`.

Then open:

- Application: http://localhost:3001
- API health check: http://localhost:3001/api/health
- API base URL: http://localhost:3001/api

No credentials are required. The offline database is stored at `data/hub.db`, and demo data persists between restarts.

You can also start the demo by double-clicking `run.bat`. The batch file checks for Node.js, installs dependencies if `node_modules` is missing, and starts the server.

Stop the server with `Ctrl+C` in the terminal.

### 4. Reset the offline demo

Open the **Paytm console** page in the application and select **Reset demo data**. The reset restores all merchants, transactions, settlements, and follow-up states.

### 5. Run tests

In a separate PowerShell window, from the project folder:

```powershell
npm test
```

### 6. Run the production build

Build the React frontend:

```powershell
npm run build
```

Start the production server:

```powershell
npm start
```

Open http://localhost:3001. To stop the server, press `Ctrl+C`.

### Troubleshooting

- If port `3001` is already in use, set another port before starting:

  ```powershell
  $env:PORT=3002
  npm run dev
  ```

- If dependencies become inconsistent, remove `node_modules` and reinstall:

  ```powershell
  Remove-Item -Recurse -Force node_modules
  npm install
  ```

- If you see an Application Control policy error for a Rollup `.node` binary, keep `rollup` as `npm:@rollup/wasm-node@4.71.1` in `package.json` and run `npm install` again. The project uses the WebAssembly Rollup implementation to avoid native binary loading.

## Supabase cloud mode
1. Create a project at supabase.com. In SQL Editor, run all of `supabase/schema.sql`.
2. `Copy-Item .env.example .env`; set DB_MODE=supabase, SUPABASE_URL and the secret key (Project Settings, API Keys).
3. `npm run seed` (deletes and reloads demo data), then `npm run dev`.

Cloud mode needs internet and fails with an error rather than falling back. The two databases are separate; nothing syncs.

## Design
React (Vite) > Express REST > db adapter > Supabase or SQLite. Both share `server/logic.js`.
Tables: merchants > transactions > settlements; reviews holds follow-up state for issues and suggestions. Money is integer paise.

- Gross = successful payments. Net = gross - refunds. Expected settlement = amount - refund - fee.
- Unsettled = expected amount of successful payments with no settlement record. Pending for 2 days, then overdue.
- Demo fees: UPI 0%, Card 1.5%, Wallet 1% (invented for the demo).
- Previous period = same length and time of day, immediately before. Days are IST.
- Reviewing or resolving never changes amounts or reconciliation state.

## API
GET: /health, /dashboard, /merchants, /merchants/:id, /merchants/:id/analytics, /transactions, /transactions/:id, /reconciliation/summary, /reconciliation/issues, /analytics/sales, /analytics/payment-methods, /analytics/payment-health, /recommendations, /engagement, /rewards, /notifications, /growth/overview, /reports/transactions.csv
PATCH: /reconciliation/issues/:id, /recommendations/:id, /notifications/:id. POST: /demo/reset.
Query: merchant (m1-m3), days (1,7,30), and for transactions search, status, method, settlement, from, to, page.

## Demo script
Dashboard (Sharma Kirana): sales, failure alert, health score. Reconciliation: open a mismatch, read why and what to do, add a note, open a support case. Back to Dashboard: complete a suggestion. Rewards: history and milestones. Paytm console: who needs help.

Problem: "paid" and "settled" look alike to shopkeepers. Differentiators: explain-and-act reconciliation, a transparent health score, a support case tracker and a growth console built from the same data.

## Success metrics (to test in a real pilot, nothing is proven)
| KPI | Measurement | In demo |
|---|---|---|
| Acceptance / failure rate | success or failed / completed attempts | yes |
| Issue resolution and reconciliation time | detected to resolved timestamps | no |
| Weekly active and retained merchants | merchants paid-to this week / also last week | yes |
| Tool adoption, suggestion engagement | merchants using or acting / active | partly |
| Support load | tickets / active merchant | no |

Hypothesis: clearer settlement answers reduce support contacts and improve retention. Compare a pilot group with a control group.

## Limits
No authentication (merchant selector is demo only); do not expose this server publicly, since it uses a privileged key in cloud mode. A real release needs auth, authorisation, security and compliance review.
