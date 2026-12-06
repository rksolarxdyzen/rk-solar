import {
  formatQuotationNumber,
  isNumberingFormat,
  periodKeyForFormat,
  type NumberingFormat,
} from "@/lib/quotations/quotation-numbering";

export type InvoiceNumberingSettings = {
  invoice_prefix?: string | null;
  invoice_numbering_format?: string | null;
  invoice_next_number?: number | null;
  invoice_number_padding?: number | null;
  invoice_numbering_period?: string | null;
};

export function resolveInvoiceNumberingFormat(
  settings: InvoiceNumberingSettings
): NumberingFormat {
  return isNumberingFormat(settings.invoice_numbering_format ?? "")
    ? (settings.invoice_numbering_format as NumberingFormat)
    : "prefix_slash_year_seq";
}

export function allocateInvoiceNumberFromSettings(
  settings: InvoiceNumberingSettings,
  date = new Date()
): { invoiceNo: string; nextSequence: number; period: string; format: NumberingFormat } {
  const format = resolveInvoiceNumberingFormat(settings);
  const padding = Number(settings.invoice_number_padding ?? 4);
  const prefix = settings.invoice_prefix?.trim() || "RKB";
  const period = periodKeyForFormat(format, date);
  const reset = (settings.invoice_numbering_period ?? period) !== period;
  const sequence = reset ? 1 : Number(settings.invoice_next_number ?? 1);

  return {
    invoiceNo: formatQuotationNumber({ prefix, format, sequence, padding, date }),
    nextSequence: sequence + 1,
    period,
    format,
  };
}

export { isNumberingFormat, periodKeyForFormat, type NumberingFormat };
