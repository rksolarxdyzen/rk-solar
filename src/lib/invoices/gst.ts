/** Forward GST: taxable × rate → CGST/SGST halves (intra-state default). */

export const GST_RATE_OPTIONS = [0, 5, 12, 18, 28] as const;
export type GstRate = (typeof GST_RATE_OPTIONS)[number];

export type InvoiceLineInput = {
  description: string;
  hsn_sac?: string;
  qty: number;
  unit?: string;
  rate: number;
  gst_rate: number;
};

export type ComputedInvoiceLine = InvoiceLineInput & {
  sort_order: number;
  taxable_amount: number;
  cgst_amount: number;
  sgst_amount: number;
  igst_amount: number;
  line_total: number;
};

export type InvoiceTotals = {
  taxable_total: number;
  cgst_total: number;
  sgst_total: number;
  igst_total: number;
  grand_total: number;
};

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function computeInvoiceLine(
  input: InvoiceLineInput,
  sort_order: number,
  interState = false
): ComputedInvoiceLine {
  const qty = Math.max(0, Number(input.qty) || 0);
  const rate = Math.max(0, Number(input.rate) || 0);
  const gstRate = Math.max(0, Number(input.gst_rate) || 0);
  const taxable = round2(qty * rate);
  const gstAmount = round2((taxable * gstRate) / 100);

  let cgst = 0;
  let sgst = 0;
  let igst = 0;
  if (interState) {
    igst = gstAmount;
  } else {
    cgst = round2(gstAmount / 2);
    sgst = round2(gstAmount - cgst);
  }

  return {
    description: input.description.trim(),
    hsn_sac: input.hsn_sac?.trim() || "",
    qty,
    unit: input.unit?.trim() || "Nos",
    rate,
    gst_rate: gstRate,
    sort_order,
    taxable_amount: taxable,
    cgst_amount: cgst,
    sgst_amount: sgst,
    igst_amount: igst,
    line_total: round2(taxable + cgst + sgst + igst),
  };
}

export function computeInvoiceTotals(lines: ComputedInvoiceLine[]): InvoiceTotals {
  return {
    taxable_total: round2(lines.reduce((s, l) => s + l.taxable_amount, 0)),
    cgst_total: round2(lines.reduce((s, l) => s + l.cgst_amount, 0)),
    sgst_total: round2(lines.reduce((s, l) => s + l.sgst_amount, 0)),
    igst_total: round2(lines.reduce((s, l) => s + l.igst_amount, 0)),
    grand_total: round2(lines.reduce((s, l) => s + l.line_total, 0)),
  };
}
