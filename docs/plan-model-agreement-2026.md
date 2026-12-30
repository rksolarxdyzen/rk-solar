# Plan — Model Agreement (PM Surya Ghar Annexure 2) on RK Bhabhor

**App:** `Apps/RK-Solar` (UI brand **RK Bhabhor**)  
**Date:** 2026-12-30  
**Status:** Implemented 2026-12-30 with §10 defaults (Survey Done onward; print with blanks + toolbar warning; vendor RK Bhabhor + quotation letterhead; stamp.svg; UPPERCASE name). Not deployed.  
**Source to port:** Shree Shyam Engineering model agreement (`docs/plan-model-agreement-2026.md`, Annexure 2 print/PDF).  
**Sample:** official *Model Draft Agreement* (PM – Surya Ghar). RK Bhabhor has no client-specific signed sample in the repo yet.  
**Migrations:** none. All fields already exist on `leads` / `quotations` / `surveys`.

Not the same tenant as RK Renewable (`Apps/KT-Renewable-Energy`). Do not copy RK Renewable letterhead, GST, or ICICI details.

---

## 1. Request, as understood

Add the same **Model Agreement** download to RK Bhabhor.

The printed agreement **must** include:

| Required on the PDF | Meaning |
|---|---|
| Customer full name | `leads.name` |
| Consumer number | `leads.consumer_number` |
| Complete address | `leads.address` + `leads.city` (State Gujarat; PIN blank unless stored) |
| Type of solar panel | Brand + technology from the quote / Won |
| Module size | Wp label from the quote (e.g. 540 Wp) |
| Inverter details | Make + kW from the quote / Won |
| kW capacity | System size |
| Other necessary information | Phone, panel count, quote no, payment plan / meter type when known, vendor block, dates |

Official Annexure 2 only fills **name, address, district, date**. The extra technical fields are an RK Bhabhor requirement, so they go on a **Schedule of system particulars** page (and the consumer box), without rewriting the statutory clauses.

---

## 2. What exists today

| Place | Status |
|---|---|
| RK Bhabhor | No model-agreement route, button, or files. |
| Shree Shyam | Working print flow: `/leads/[id]/model-agreement`, header + Sales tab button, Annexure 2 text, stamp PNG. Fills name / address / city / today’s date only. |
| RK Bhabhor data | `leads.name`, `address`, `city`, `phone`, `consumer_number` (Won + feasibility). Won: `won_panel_name`, `won_panel_quantity`, `won_inverter_company`, `won_system_size_kw`, `meter_type`, `payment_plan`. Quotes: `module_type_name`, `module_company_name`, `module_capacity_label`, `panel_count`, `inverter_type_name`, `inverter_size_label`, `system_size_kw`, `quotation_no`. Survey: `recommended_system_kw` / `capacity_kw`. |
| Letterhead | `src/lib/quotations/brand.ts` address / phone / GST are **blank** until the client supplies them. Quotation template + company settings may already hold saved letterhead. |
| Stamp | Quotation stamp `public/brand/stamp.svg` exists. No dedicated model-agreement stamp PNG. |
| Print stack | `(print)` layout already used for quotations, payment documents, invoices. |

`getLead` already loads the survey. The print page will also load the accepted quote, or the latest solar quote if none is accepted.

---

## 3. Product rules

No new sales stage, Won gate, payment, or portal document type.

| Rule | Proposed default |
|---|---|
| Who | Anyone who can already open the lead. No new authority. |
| When the button shows | From **Survey Done** onward: `survey.completed_at` set **and** stage ≥ `survey_completed`. Hidden on New Lead and mid-survey. Stays visible after Quoted / Won so staff can re-print. |
| Name missing | Button hidden / print 404. Real leads always have a name. |
| Consumer number, address, panel, module size, inverter, kW missing | Print still allowed. Missing lines show a blank underline and a **toolbar warning** listing what to fill. Do not invent values. |
| Date | Print date in Asia/Kolkata, `DD-MM-YYYY`. |
| After Won | Prefer Won fields, then accepted quote, then latest solar quote, then survey kW. |

Why not require consumer number before print: it is captured at **Confirm Won** (and feasibility). Survey Done customers often need the agreement **before** Won. Blocking would make the feature unused on the stage where banks/DISCOM usually ask for it.

---

## 4. Data mapping

### 4.1 Consumer block (page 1 + signature page)

| PDF line | Source |
|---|---|
| Date | Today, IST |
| First Party (Consumer) | `lead.name` (UPPERCASE, same as Shree Shyam sample) |
| Consumer number | `lead.consumer_number` |
| Phone | `lead.phone` |
| Address | `lead.address` |
| District | `lead.city` |
| State | `GUJARAT` |
| PIN | blank (no lead PIN column) |

**Complete address** on the PDF is one line: `[address], [city], Gujarat` with empty parts omitted. Signature page repeats Name / Address / District / State / PIN / Date.

### 4.2 Schedule — system particulars (new last page, or block after the consumer box if it fits)

Priority: Won → accepted quotation (`accepted_quotation_id`) → latest quotation for the lead → survey.

| Particular | Source order |
|---|---|
| System capacity (kW) | `won_system_size_kw` → quote `system_size_kw` → survey `capacity_kw` → `recommended_system_kw` |
| Type of solar panel | `won_panel_name` → quote `module_type_name` or `module_company_name` (never a hard-coded brand) |
| Module size | quote `module_capacity_label` (Wp). If missing, leave blank — do not guess from kW. |
| Number of modules | `won_panel_quantity` → quote `panel_count` → `expected_panel_count` |
| Inverter | `won_inverter_company` + quote `inverter_size_label` (e.g. `VSOLE · 3 kW`) |
| Quotation no. | accepted / latest quote `quotation_no` |
| Meter type / payment plan | `meter_type`, `payment_plan` when set |

### 4.3 Vendor (Second Party)

Do **not** copy Shree Shyam’s Porbandar address or RK Renewable’s Borsad / ICICI details.

Load, in order:

1. Saved quotation template `companyAddress` / `companyPhone` / legal name if present  
2. `quotation_company_settings.from_name`, `from_phone`  
3. Fallback name **RK Bhabhor** and blank address/phone lines  

If letterhead is still blank, the vendor address prints blank and the toolbar warns. Confirm the legal vendor name and registered office before go-live (§10).

---

## 5. Document

Port Annexure 2 clause text **verbatim** from Shree Shyam (`model-agreement-content.ts`). Keep typos in the official draft unless you ask to clean them.

Pages:

1. Title, execution date, parties, whereas, **consumer box** (name, consumer no, full address, phone)  
2–3. First Party clauses 1–6 and Second Party clauses (same split as Shree Shyam)  
4. Remaining clauses, disclaimer, signatures. Vendor side uses RK Bhabhor stamp (`/brand/stamp.svg`) unless a better stamp is supplied.  
5. **Schedule of system particulars** — capacity, panel type, module size, module count, inverter, consumer number, quote no.

Print: A4 HTML + browser Print / Save as PDF, same pattern as quotation print. Route is a normal hard navigation (`/leads/[id]/model-agreement`), not a SoftLink page.

---

## 6. UX

- Lead header (`lead-header-actions.tsx`): **Model agreement** beside survey / quotation actions, when the gate passes.  
- Same link on the Sales tab survey-complete card.  
- Opens `/leads/[id]/model-agreement` in a new tab.  
- Toolbar: Back, Print / Save PDF, and missing-field warnings.  
- Document `<title>`: `Model-Agreement-{NAME}-{DD-MM-YYYY}`.

---

## 7. Files

**New**

- `src/lib/agreements/model-agreement-content.ts` — Annexure 2 text (from Shree Shyam)  
- `src/lib/agreements/model-agreement.ts` — gate, date, field builder including system particulars  
- `src/components/agreements/model-agreement-document.tsx`  
- `src/components/agreements/model-agreement-toolbar.tsx`  
- `src/components/leads/model-agreement-download-button.tsx`  
- `src/app/(print)/leads/[id]/model-agreement/page.tsx`  
- `scripts/qa-model-agreement.cjs`  
- `docs/qa-model-agreement-2026.md`

**Edit**

- `src/components/leads/lead-header-actions.tsx`  
- `src/components/leads/survey-complete-panel.tsx` or sales actions (button on Sales tab)

**Not touched:** pipeline stages, Won gate, payments, quotations numbering, inventory.

---

## 8. QA (`playbooks/feature-qa-gate.md`)

Load `Apps/RK-Solar/.env.local`. Anon key + user login only. Never service role.

1. Mapper: Adani quote → panel type contains Adani, not a hard-coded Waaree; kW and Wp from the quote.  
2. Won lead → consumer number, `won_panel_name`, inverter, kW preferred over an older quote.  
3. Gate: survey not completed → print 404 / no button; Survey Done → allowed.  
4. Admin session → `GET /leads/<id>/model-agreement` contains lead name, address, consumer number when present.  
5. Dealer → own lead only (existing lead visibility).  
6. Missing consumer number → page still renders; warning listed; line blank.  
7. Manual: Print → Save as PDF, consumer + schedule readable on A4.

SKIP HTTP if the local app or QA logins are not running. Report PASS / FAIL / SKIP in the reply.

---

## 9. Out of scope

- Saving the PDF into Storage or portal documents  
- E-sign  
- Editing Annexure 2 clauses in Settings  
- Auto-download when the survey completes  
- Porting to RK Renewable unless asked  
- Changing Confirm Won or feasibility consumer capture  

---

## 10. Decisions (confirm before implement)

Proposed default in **bold**.

1. **When to show:** **Survey Done onward** (needs completed survey). Alternative: also on New Lead, like Shree Shyam after 2026-12-16.  
2. **Missing consumer number / panel / inverter / kW:** **print with blanks + warning**. Alternative: block print until every required field is filled (usually only after Won).  
3. **Vendor legal name and registered office:** **RK Bhabhor + address from saved quotation letterhead**. Please send the exact Second Party name, office address, phone, and GSTIN if letterhead is still blank.  
4. **Stamp:** **existing quotation `stamp.svg`**. Alternative: supply a company stamp image.  
5. **Name casing:** **UPPERCASE**.

Reply with any changes, or say **implement** to build with these defaults.
