## QA report — RK Bhabhor (RK-Solar) — Sales invoices
- Result: PASSED
- Env: https://vmuymmlsjoqglrkldmzp.supabase.co · schema `public`
- Auth: user sessions only (no service_role)
- Cases: 9 passed / 0 failed / 1 skipped / 0 blocked

| # | Case | Expected | Actual | Verdict |
|---|------|----------|--------|---------|
| 1 | Migration 093 present | 093_sales_invoices.sql | ok | PASS |
| 2 | Migration: tables + authority + RPC + RKB | sales_invoices + allocate_next_invoice_number | ok | PASS |
| 3 | Authorities catalog | view_invoices + manage_invoices | ok | PASS |
| 4 | Nav: Invoices beside Quotes | /invoices | ok | PASS |
| 5 | Nav access: /invoices gated | case /invoices | ok | PASS |
| 6 | UI routes: list/new/settings/print | all present | ok | PASS |
| 7 | Actions: draft/issue/RPC branding | issue via RPC | ok | PASS |
| 8 | Print stamp uses RK brand stamp | /brand/stamp.svg | ok | PASS |
| 9 | 092 payment docs still present (separate) | 092 kept | ok | PASS |
| 10 | Owner sign-in | QA_OWNER_* | env missing — apply 093 on live then retest | SKIP |

- Action: apply `supabase/migrations/093_sales_invoices.sql` on live Supabase before go-live.
