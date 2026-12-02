import { BRAND } from "@/lib/brand";
import {
  PAYMENT_MILESTONE_LABELS,
  type PaymentMilestone,
} from "@/lib/domain/payments";

export type PaymentDocKind = "receipt" | "tax_invoice";

export type PaymentDocPayload = {
  customerName: string;
  customerPhone: string;
  customerAddress?: string | null;
  consumerNumber?: string | null;
  milestone?: PaymentMilestone | null;
  milestoneLabel?: string | null;
  amount: number;
  method?: string | null;
  transactionId?: string | null;
  paidAt?: string | null;
  bankReference?: string | null;
  systemSizeKw?: number | null;
  panelName?: string | null;
  inverterCompany?: string | null;
  projectTotal?: number | null;
  note?: string | null;
};

export function formatPaymentDocNumber(kind: PaymentDocKind, year: number, seq: number) {
  const prefix = kind === "receipt" ? "RKS-RCPT" : "RKS-INV";
  return `${prefix}-${year}-${String(seq).padStart(4, "0")}`;
}

export function paymentDocTitle(kind: PaymentDocKind) {
  return kind === "receipt" ? "Payment Receipt" : "Tax Invoice";
}

export function companyPrintBlock() {
  return {
    name: BRAND.name,
    tagline: BRAND.marketingTagline,
  };
}

export function milestoneLabel(m: string | null | undefined) {
  if (!m) return null;
  return PAYMENT_MILESTONE_LABELS[m as PaymentMilestone] ?? m;
}
