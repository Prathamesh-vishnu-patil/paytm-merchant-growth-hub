# Paytm Merchant Growth Hub
Independent hackathon prototype. Not an official Paytm app, no Paytm systems, all data simulated.

## Run on Windows (offline demo)
Install Node.js LTS (22.13+), extract, then in PowerShell:

    npm install     # needs internet once
    npm run dev     # or double-click run.bat

Open http://localhost:3001 (API at http://localhost:3001/api). No credentials needed. Data persists in data/hub.db. Reset: button in Paytm console.
Production check: `npm run build` then `npm start`. Tests: `npm test`.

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
