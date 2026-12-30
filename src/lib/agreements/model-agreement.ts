import { SALES_STAGE_ORDER, type SalesStage } from "@/lib/domain/workflow";
import type { LeadWithRelations } from "@/lib/domain/types";

export const MODEL_AGREEMENT_DEFAULT_STATE = "GUJARAT";
export const MODEL_AGREEMENT_VENDOR_FALLBACK_NAME = "RK Bhabhor";
export const MODEL_AGREEMENT_STAMP_SRC = "/brand/stamp.svg";

export type ModelAgreementQuoteInput = {
  quotation_no?: string | null;
  template_kind?: string | null;
  module_type_name?: string | null;
  module_company_name?: string | null;
  module_capacity_label?: string | null;
  panel_count?: number | null;
  inverter_type_name?: string | null;
  inverter_size_label?: string | null;
  system_size_kw?: number | null;
};

export type ModelAgreementVendor = {
  name: string;
  registeredOffice: string;
  phone: string;
};

export type ModelAgreementFields = {
  consumerName: string;
  consumerNumber: string;
  consumerPhone: string;
  consumerAddress: string;
  completeAddress: string;
  district: string;
  state: string;
  pinCode: string;
  agreementDate: string;
  capacityKw: string;
  panelType: string;
  moduleSize: string;
  panelCount: string;
  inverterDetails: string;
  quotationNo: string;
  meterType: string;
  paymentPlan: string;
  vendor: ModelAgreementVendor;
  missing: string[];
};

/** DD-MM-YYYY in Asia/Kolkata. */
export function formatModelAgreementDate(date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).formatToParts(date);
  const day = parts.find((p) => p.type === "day")?.value ?? "01";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  const year = parts.find((p) => p.type === "year")?.value ?? "1970";
  return `${day}-${month}-${year}`;
}

/**
 * Survey Done onward: digital survey completed and stage ≥ survey_completed.
 * Stays available after quote / Won so staff can reprint.
 */
export function canDownloadModelAgreement(
  lead: Pick<LeadWithRelations, "name" | "sales_stage" | "survey">
): boolean {
  if (!lead.name?.trim()) return false;
  if (!lead.survey?.completed_at) return false;
  const idx = SALES_STAGE_ORDER.indexOf(lead.sales_stage as SalesStage);
  const surveyDoneIdx = SALES_STAGE_ORDER.indexOf("survey_completed");
  if (idx < 0 || surveyDoneIdx < 0) return false;
  return idx >= surveyDoneIdx;
}

function firstText(...values: Array<string | null | undefined>): string {
  for (const value of values) {
    const trimmed = value?.trim();
    if (trimmed) return trimmed;
  }
  return "";
}

function firstNumber(...values: Array<number | null | undefined>): number | null {
  for (const value of values) {
    const n = Number(value);
    if (Number.isFinite(n) && n > 0) return n;
  }
  return null;
}

function formatKw(value: number | null): string {
  if (value == null) return "";
  return `${Number(value.toFixed(2))} kW`;
}

function panelTypeFrom(
  lead: LeadWithRelations,
  quote: ModelAgreementQuoteInput | null
): string {
  const won = lead.won_panel_name?.trim() || "";
  if (won) return won;
  return firstText(quote?.module_type_name, quote?.module_company_name);
}

function inverterFrom(
  lead: LeadWithRelations,
  quote: ModelAgreementQuoteInput | null
): string {
  const make = firstText(lead.won_inverter_company, quote?.inverter_type_name);
  const size = quote?.inverter_size_label?.trim() || "";
  return [make, size].filter(Boolean).join(" · ");
}

export function buildCompleteAddress(
  address: string,
  city: string,
  state: string
): string {
  return [address, city, state].map((part) => part.trim()).filter(Boolean).join(", ");
}

export function buildModelAgreementFields(
  lead: LeadWithRelations,
  quote: ModelAgreementQuoteInput | null,
  vendor: ModelAgreementVendor,
  date: Date = new Date()
): ModelAgreementFields {
  const name = (lead.name ?? "").trim();
  const address = (lead.address ?? "").trim();
  const district = (lead.city ?? "").trim();
  const state = MODEL_AGREEMENT_DEFAULT_STATE;
  const consumerNumber = (lead.consumer_number ?? "").trim();
  const capacity = firstNumber(
    lead.won_system_size_kw,
    quote?.system_size_kw,
    lead.survey?.capacity_kw,
    lead.recommended_system_kw
  );
  const panelType = panelTypeFrom(lead, quote);
  const moduleSize = quote?.module_capacity_label?.trim() || "";
  const panelCountNum = firstNumber(
    lead.won_panel_quantity,
    quote?.panel_count,
    lead.expected_panel_count
  );
  const inverterDetails = inverterFrom(lead, quote);

  const missing: string[] = [];
  if (!consumerNumber) missing.push("Consumer number");
  if (!address) missing.push("Address");
  if (!panelType) missing.push("Solar panel type");
  if (!moduleSize) missing.push("Module size");
  if (!inverterDetails) missing.push("Inverter details");
  if (capacity == null) missing.push("kW capacity");
  if (!vendor.registeredOffice.trim()) missing.push("Vendor registered office");

  return {
    consumerName: name ? name.toUpperCase() : "",
    consumerNumber,
    consumerPhone: (lead.phone ?? "").trim(),
    consumerAddress: address,
    completeAddress: buildCompleteAddress(address, district, state),
    district,
    state,
    pinCode: "",
    agreementDate: formatModelAgreementDate(date),
    capacityKw: formatKw(capacity),
    panelType,
    moduleSize,
    panelCount: panelCountNum != null ? String(panelCountNum) : "",
    inverterDetails,
    quotationNo: quote?.quotation_no?.trim() || "",
    meterType: (lead.meter_type ?? "").trim(),
    paymentPlan: (lead.payment_plan ?? "").trim(),
    vendor: {
      name: vendor.name.trim() || MODEL_AGREEMENT_VENDOR_FALLBACK_NAME,
      registeredOffice: vendor.registeredOffice.trim(),
      phone: vendor.phone.trim(),
    },
    missing,
  };
}

export function modelAgreementPrintTitle(fields: ModelAgreementFields): string {
  const slug = (fields.consumerName || "Lead").replace(/\s+/g, "-").slice(0, 48);
  return `Model-Agreement-${slug}-${fields.agreementDate}`;
}

export function blankOr(value: string): string {
  return value.trim() ? value : "____________________";
}
