# RK Bhabhor revise — WhatsApp, Won autofills, Service, Receipts/Invoices

**App:** `Apps/RK-Solar` (brand RK Bhabhor)  
**Deliverable:** `Deliverables/rk-solar` → deploy `DeployScripts/deploy-rk-solar.ps1`  
**Created:** 2026-12-03  
**Status:** Implemented 2026-12-03 (Phases A–F in code; apply `091`/`092` on Supabase before go-live)  
**Assets:** `docs/revise-assets/`  
**Lineage:** KT CRM (`Solar-Ops-Knowledge/blueprints/crm-kt-family.md`)  
**Playbooks:** quotations, payments-milestones, liaison-meter-subsidy, maintenance-tickets, feature-qa-gate  

Do **not** invent sales stages. Keep Token → Pre-dispatch → Final; Accounts **verify ≠ record**.

---

## Client asks → product meaning

| Client ask | Decision |
|------------|----------|
| WhatsApp on quotations | Direct `wa.me/[digits]` using customer phone (no prefilled body) |
| Inverter autofill | Prefill Won inverter brand (+ size when available) from preferred/selected quotation |
| Payment received checkbox | Recare-style **Received** ticks per Token / Pre-dispatch / Final on Confirm Won → create **pending** payment rows |
| Consumer # via feasibility | **A:** staff enters consumer number on Feasibility form → copy onto lead + Confirm Won |
| Service error | Harden `/maintenance` SoftLink crash (screenshot was Dyzen; RK fix shipped v11 — re-verify + tighten) |
| Payment receipt + invoice | **B:** generate printable **Receipt** + **Tax Invoice** PDFs with numbering + print routes |

---

## Phases

| Phase | Scope | Migration |
|-------|--------|-----------|
| A | Quotation WhatsApp `wa.me` on detail + list | none |
| B | Won inverter autofill from quotation | none |
| C | Received ticks on Confirm Won → pending payments | none |
| D | Feasibility consumer number → lead / Won | `091` |
| E | Service `/maintenance` SoftLink harden | none (confirm `011`/`012`) |
| F | Payment Receipt + Tax Invoice PDFs | `092` |

## Out of scope

- OCR of bill/feasibility PDF
- Auto WhatsApp message body / PDF attach via API
- Changing Token/Pre-dispatch/Final stage machine
- Inventory supplier invoices

## Success criteria

- Quotations detail/list: WhatsApp opens `wa.me` for customer phone
- Confirm Won: inverter from quote; Received ticks create pending payments
- Feasibility consumer number fills lead and Won
- `/maintenance` does not hard-crash
- Verified payment can print numbered Receipt; customer can print numbered Tax Invoice
