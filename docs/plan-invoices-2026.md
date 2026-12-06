# Plan — Sales invoices for RK Bhabhor (SSE-style)

**Status:** Implemented 2026-12-06 (code + `093`; apply migration on live before go-live)  
**Date:** 2026-12-06  
**App:** `Apps/RK-Solar` (UI brand **RK Bhabhor**; folder/slug still `rk-solar`)  
**Deliverable:** `Deliverables/rk-solar` → `DeployScripts/deploy-rk-solar.ps1`  
**Reference implementation:** `Apps/Shree-Shyam-Engineering` — `docs/plan-invoices-2026.md` (implemented) + migration **`094`**, routes `/invoices`, `/settings/invoices`  
**Blueprint:** `Solar-Ops-Knowledge/blueprints/crm-kt-family.md`  
**Playbooks:** `feature-qa-gate.md`, `payments-milestones.md` (unchanged)

**Scope (hard):** Thin **sales invoice** create / list / issue / void / print + **invoice numbering settings** — same product shape as SSE.  
**Out of scope:** Full DJ/MK `acct_*` ledger, GSTR-1/3B, e-invoice, purchase bills, credit notes, auto payment clearing, WhatsApp/email PDF send.

---

## 1. Goal

Staff at RK Bhabhor can:

1. **Create** a GST tax invoice (buyer, lines, CGST/SGST, totals) and **print / Save as PDF**.
2. Configure a **separate invoice number series** (prefix, padding, next sequence, FY period) under Settings — not the quotation `RKS-…` series and not the payment-doc series from **`092`**.

Nothing else for v1.

---

## 2. What already exists in RK Bhabhor (do not confuse)

| Existing | Role | Stay / change |
|----------|------|----------------|
| Quotation builder + `quotation_company_settings` | Commercial proposal | Unchanged; own prefix `RKS` |
| **`092` payment_documents** (`receipt` / `tax_invoice`) | One-click Receipt / Tax Invoice from **Customer Payments** tied to a lead | **Keep.** Different entity, different numbers (`payment_document_sequences`). Do **not** merge into `sales_invoices` in v1 |
| Portal `doc_type = invoice` | Customer uploads / staff vault files | Unchanged |
| Inventory “invoice” import | Stock inward OCR/heuristics | Unchanged (warehouse) |
| Stamp `public/brand/stamp.svg` | Quote / payment docs | Reuse on sales-invoice print when `show_stamp` |

SSE did not have payment_documents when invoices shipped; RK does. The plan must treat **payment Tax Invoice** and **sales invoice module** as two tools until the client asks to unify.

---

## 3. Why copy SSE, not DJ accounts

| Option | Fit for RK Bhabhor |
|--------|--------------------|
| **SSE sales invoices** | Same hybrid CRM+inventory lineage; thin create/list/issue/void/print + numbering. **Preferred port.** |
| **DJ / MK accounts** | Full GST books + vouchers — far beyond “add invoice like SSE”. |
| **Phoenix Renewable** | Standalone invoice app; different stack/UI. Borrow ideas only. |
| **New from scratch** | Wasteful — SSE already has the module. |

**Approach:** Port SSE’s invoice module into `Apps/RK-Solar` with RK brand, next migration number, and explicit separation from `092` payment docs. Reuse RK auth, company, Won+ lead picker, stamp asset.

---

## 4. Product rules (do not invent)

| Rule | Detail |
|------|--------|
| Separate from quotations | Invoice numbers ≠ quotation numbers (`RKS-…`). Own settings table + sequence. |
| Separate from `092` payment tax invoice | `/invoices` module does not replace Customer Details → Generate invoice. Numbers must not collide (different tables/prefixes). |
| Separate from portal upload | Generating a sales invoice does **not** auto-upload to portal Docs in v1. |
| Separate from inventory challan / inward | Stock docs stay inventory. |
| No stage gate | Creating/issuing an invoice does **not** move `sales_stage`. Optional `lead_id` for prefill only. |
| Authority | New keys: `view_invoices`, `manage_invoices` (mirror SSE). Numbering UI: `manage_settings` **or** `manage_invoices` for Admin. Default grant: Admin, Accounts, Sales Manager. |
| Own Supabase | Apply migration on RK Bhabhor’s project only — never KT Renewable / SSE keys. |
| Letterhead | Seller/GSTIN/bank often blank today — seed editable fields in `invoice_company_settings`; staff fill before first issue. |

---

## 5. Functional scope (v1) — mirror SSE

### 5.1 Invoice creation

| Capability | v1 |
|------------|----|
| List | `/invoices` — number, date, buyer, amount, status |
| New | `/invoices/new` |
| Detail / edit draft | `/invoices/[id]`, `/invoices/[id]/edit` |
| Print | `/invoices/[id]/print` · Print → Save as PDF |
| Status | `draft` → `issued` (locks number); `void` (keeps number) |
| Buyer | Name, address, phone, GSTIN (optional); optional pick from **Won+ customer** to prefill |
| Seller | From `invoice_company_settings` (name, address, GSTIN, phone, email, bank) |
| Lines | Description, HSN/SAC, qty, unit, rate, GST %; add/remove |
| GST | Forward taxable × rate; Gujarat default **CGST+SGST**; IGST column reserved (0 unless later) |
| Defaults | Line GST **5% / 18%** selectable (SSE default 18%) |
| Totals | Taxable, CGST, SGST, grand total, amount in words |
| Stamp | `show_stamp` toggle → `public/brand/stamp.svg` |
| Prefill from quotation | **Skip** in v1 (same as SSE go); optional later |

### 5.2 Invoice numbering settings

| Setting | Purpose |
|---------|---------|
| Prefix | Default **`RKB`** (or `RKS/INV` if client prefers — lock on go; avoid clashing with `092` doc numbers) |
| Format | Reuse SSE/quotation helpers (`prefix_slash_year_seq` default like SSE → e.g. `RKB/0001/2026`) |
| Padding | 3–6 |
| Next number | Editable |
| Period / FY | Reset when period key changes (Asia/Kolkata; mirror SSE numbering.ts) |

**UI:** `/settings/invoices` (SSE pattern). Quotation template “Settings” link stays separate.

### 5.3 Allocate number safely

RK already learned (KT/RK Renewable **073**) that bumping sequences via client upsert on settings RLS breaks dealers/sales. For invoices:

- Prefer **SECURITY DEFINER** RPC `allocate_next_invoice_number()` (same idea as SSE allocate / KT quote allocate), callable by `manage_invoices`.
- Allocate on **issue** (drafts do not burn numbers) — SSE default.

---

## 6. Data model

New migration (**`093_sales_invoices.sql`** — next after `092`):

```text
authorities: view_invoices, manage_invoices
role seeds: admin, accounts, sales_manager

invoice_company_settings (
  company_id PK → companies
  invoice_prefix default 'RKB'
  invoice_next_number, invoice_number_padding
  invoice_numbering_format, invoice_numbering_period
  seller_name, seller_address, seller_gstin, seller_phone, seller_email
  bank_account_name, bank_name, bank_account_number, bank_ifsc, bank_branch
  updated_at
)

sales_invoices (
  id, company_id, invoice_no nullable until issue
  invoice_date, status draft|issued|void
  lead_id nullable
  buyer_*, notes
  taxable_total, cgst_total, sgst_total, igst_total, grand_total
  amount_in_words, show_stamp
  created_by, created_at, updated_at, issued_at, voided_at
  unique (company_id, invoice_no) where invoice_no is not null
)

sales_invoice_lines (
  id, invoice_id, sort_order
  description, hsn_sac, qty, unit, rate, taxable_amount
  gst_rate, cgst_amount, sgst_amount, igst_amount, line_total
)
```

RLS: company-scoped; select with `view_invoices` / `manage_invoices` / `full_access`; write with `manage_invoices` / `full_access`. Settings manage: `manage_invoices` or `manage_settings`.

**Do not** introduce `acct_vouchers` / `acct_series`.  
**Do not** alter `payment_documents` / `payment_document_sequences`.

Seed `invoice_company_settings` for the RK Bhabhor company row (slug `rk-solar` / renamed company from **`088`**).

---

## 7. UX / nav

| Surface | Placement |
|---------|-----------|
| Nav | **Invoices** beside **Quotes** (SSE) — Sales / primary CRM chrome |
| Create | **New invoice** on list |
| Settings | `/settings/invoices` — numbering + seller/bank |
| Print | Sticky toolbar like quotation / payment docs |
| Customer Details | **No** requirement to replace `TaxInvoiceButton` in v1; optional later link “Open sales invoices for this customer” |

Visual: RK tokens (`#3158a6` / `#e87a1a`); A4 print CSS from SSE `tax-invoice-document` adapted (not Phoenix plate). SoftLink: follow RK local-first patterns for list/detail if invoices join SoftLink registry; print stays hard-nav.

---

## 8. Port map (SSE → RK)

| SSE | RK Bhabhor |
|-----|------------|
| `supabase/migrations/094_sales_invoices.sql` | `093_sales_invoices.sql` (adapt prefix seed `RKB`, company id/slug) |
| `src/lib/invoices/*` | Copy + brand tweaks |
| `src/actions/invoices.ts` | Copy; use RK `createClient` / auth helpers |
| `src/components/invoices/*` | Copy; stamp path → RK brand stamp |
| Routes under `(dashboard)/invoices`, `(print)/invoices`, `settings/invoices` | Same paths |
| `authorities.ts` + `nav-access.ts` + app-shell / nav | Wire `view_invoices` / `manage_invoices` |
| `scripts/qa-invoices.cjs` + `docs/qa-invoices-2026.md` | Port harness against RK `.env.local` |

Avoid copy-paste of SSE company UUID / `SSE` prefix / Shree Shyam seller strings.

---

## 9. Explicitly out of scope (v1)

- DJ double-entry / GSTR / e-way / e-invoice  
- Credit / debit notes  
- Merging or retiring **`092`** payment Receipt / Tax Invoice  
- Auto-attach PDF to portal  
- Prefill from accepted quotation  
- Dealer-wide invoice list (if dealers get `manage_invoices` later — default **no**; Admin/Accounts/Sales Manager only like SSE)  
- Changing Token / Pre-dispatch / Final or install gates  

---

## 10. Implementation steps (after go)

1. Lock open decisions (§12) — especially default prefix vs payment-doc collision.  
2. Migration **`093`** + seed settings + authorities + allocate RPC if used.  
3. Port lib (GST, numbering, amount-in-words) + actions + Zod.  
4. Authorities catalog + ROLE defaults + nav + SoftLink registration if applicable.  
5. UI: list, form, detail, issue, void, print, settings.  
6. QA per `feature-qa-gate.md` → `docs/qa-invoices-2026.md` (anon + user JWT only).  
7. Update `Solar-Ops-Knowledge/apps/rk-solar.md`, `memory/app-deltas.md`, `Global Instructions/memory.md`.  
8. Sync/deploy Solar Niche when asked; **apply `093` on live Supabase** before go-live.

---

## 11. Acceptance criteria

- [x] Staff with `manage_invoices` can create a draft with ≥1 line and correct GST totals. (code)  
- [x] Issue allocates via `allocate_next_invoice_number` RPC and locks the document.  
- [x] Settings UI at `/settings/invoices` (prefix/next/padding/format + seller/bank).  
- [x] Print route + stamp (`/brand/stamp.svg`).  
- [x] Quotation / Won / payments / **`092` payment docs** unchanged.  
- [x] No DJ `acct_*` tables.  
- [x] Portal upload invoice type unchanged.  
- [x] QA `scripts/qa-invoices.cjs` PASS (live owner SKIP until credentials + **093** applied).

---

## 12. Open decisions (confirm on go)

| # | Question | Default if unanswered |
|---|----------|------------------------|
| 1 | Invoice prefix | **`RKB`** (distinct from quote `RKS` and payment-doc series) |
| 2 | GST mode | **Forward** (taxable × rate) — same as SSE |
| 3 | Allocate on create or issue? | On **issue** |
| 4 | Must link to a lead? | **No** — optional Won+ picker |
| 5 | Prefill from quotation? | **Skip** v1 |
| 6 | Nav | Beside **Quotes** |
| 7 | Who gets authority? | Admin + Accounts + Sales Manager (`view` + `manage`) |
| 8 | Keep Customer Details **Generate invoice** (`092`)? | **Yes** keep both in v1 |
| 9 | SoftLink for `/invoices` list/detail? | **Yes** if low cost; print hard-nav |
| 10 | Sample letterhead from client? | Use clean A4 + editable seller settings until supplied |

---

## 13. Effort sketch

| Work | Size |
|------|------|
| Migration `093` + RLS + seed + allocate RPC | S–M |
| Port SSE lib/actions/UI + brand | M |
| Nav / authorities / SoftLink | S |
| QA + memory | S |

**No** full accounts port. Deploy only when asked, after **`093`** applied on RK Bhabhor Supabase.

---

## 14. Related docs

- SSE plan (source of truth for behaviour): `Apps/Shree-Shyam-Engineering/docs/plan-invoices-2026.md`  
- SSE QA: `Apps/Shree-Shyam-Engineering/docs/qa-invoices-2026.md`  
- RK payment Receipt/Tax Invoice (keep): `Apps/RK-Solar/docs/reviseplan-wa-won-receipts-2026.md` Phase F + `092`  
- Knowledge card: `Apps/Solar-Ops-Knowledge/apps/rk-solar.md`
