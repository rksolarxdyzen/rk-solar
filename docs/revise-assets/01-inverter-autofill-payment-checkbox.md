# Image 1 — Confirm Won: inverter autofill + payment received checkbox

**File:** `01-inverter-autofill-payment-checkbox.png`  
**Source URL:** signed hub-project-files object `075a8cf8-d078-4cf4-845a-e5db0c9b8b96-image.png`  
**Caption (stakeholder):** inverter auto fill from the quotation. 2. Payment - give a check box to mark whether amount is received or not

## Screen region

- App: Dyzen / RK Bhabhor CRM at `dyzen.zonicks.com/pipeline`
- Overlay: centered **Confirm Won** modal over a blurred pipeline board
- Subtitle: “Complete required sections to convert Farah Qureshi.”

## UI visible (top → bottom)

1. **Inverter Details**
   - Capacity/qty-style field with value `6`
   - **INVERTER BRAND** field showing `VSole` (light/blue-tinted fill — reads as autofilled or non-primary edit)

2. **3. Final payment breakdown** (header shows **Total ₹1,80,000**)
   - **TOKEN:** `5000`
   - **PRE-DISPATCH:** `150000`
   - **FINAL:** `25000`
   - No “amount received” control beside these rows today

3. **3b. Consumer & company subsidy**
   - **CONSUMER NUMBER** empty; placeholder “Electricity / GEB consumer number”
   - Checkbox: “Subsidy pending — company will bear / recover subsidy” + helper copy about Accounts / quotation subsidy

4. **4. Documents**
   - Electricity bill (REQUIRED) with Upload control

## Annotation implications (revise plan)

| Stakeholder ask | What screenshot supports | Product implication |
|---|---|---|
| Inverter auto fill from quotation | Brand already shows `VSole` as populated | Keep/confirm autofill of inverter fields (at least brand; likely capacity) from the linked quotation when opening Confirm Won — do not force re-entry |
| Payment: checkbox if amount received | Breakdown has TOKEN / PRE-DISPATCH / FINAL amounts only | Add per-line (or overall) “received?” checkbox(es) so staff can mark which tranche(s) are collected, independent of the subsidy-pending checkbox already in 3b |

## Notes

- Existing subsidy checkbox is **not** the same as payment-received; revise should not reuse that control for payment status.
- Modal is Won-gate / conversion UX on Pipeline, not a separate Payments page.
