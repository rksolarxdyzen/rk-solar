"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireAuth, hasAuthority } from "@/lib/auth";
import { logAuditEvent } from "@/lib/audit";
import {
  formatPaymentDocNumber,
  milestoneLabel,
  type PaymentDocKind,
  type PaymentDocPayload,
} from "@/lib/payments/payment-documents";
import type { PaymentMilestone } from "@/lib/domain/payments";

async function canIssueDocs(profile: { id: string; role: string }) {
  return (
    profile.role === "admin" ||
    profile.role === "accounts" ||
    profile.role === "sales_manager" ||
    (await hasAuthority(profile.id, "record_payment")) ||
    (await hasAuthority(profile.id, "verify_payment")) ||
    (await hasAuthority(profile.id, "view_payment_queues")) ||
    (await hasAuthority(profile.id, "full_access"))
  );
}

async function nextDocNumber(
  companyId: string,
  kind: PaymentDocKind
): Promise<string> {
  const supabase = await createClient();
  const year = new Date().getFullYear();

  const { data: existing } = await supabase
    .from("payment_document_sequences")
    .select("last_value")
    .eq("company_id", companyId)
    .eq("doc_kind", kind)
    .eq("year_key", year)
    .maybeSingle();

  const next = (existing?.last_value ?? 0) + 1;

  if (existing) {
    const { error } = await supabase
      .from("payment_document_sequences")
      .update({ last_value: next })
      .eq("company_id", companyId)
      .eq("doc_kind", kind)
      .eq("year_key", year);
    if (error) throw new Error(error.message);
  } else {
    const { error } = await supabase.from("payment_document_sequences").insert({
      company_id: companyId,
      doc_kind: kind,
      year_key: year,
      last_value: next,
    });
    if (error) throw new Error(error.message);
  }

  return formatPaymentDocNumber(kind, year, next);
}

function schemaMissing(message: string) {
  return /payment_documents|payment_document_sequences|schema cache|does not exist/i.test(
    message
  );
}

export async function issuePaymentReceipt(paymentId: string) {
  const profile = await requireAuth();
  if (!(await canIssueDocs(profile))) {
    throw new Error("Missing authority to issue payment receipts");
  }

  const supabase = await createClient();
  const { data: payment, error: payErr } = await supabase
    .from("payments")
    .select(
      "id, company_id, lead_id, milestone, amount, method, transaction_id, paid_at, bank_reference, verification_status, notes"
    )
    .eq("id", paymentId)
    .eq("company_id", profile.company_id)
    .single();

  if (payErr || !payment) throw new Error("Payment not found");

  const isAdmin = profile.role === "admin";
  if (payment.verification_status !== "verified" && !isAdmin) {
    throw new Error("Receipts can be issued after Accounts verifies the payment");
  }

  const { data: existing } = await supabase
    .from("payment_documents")
    .select("id, doc_number")
    .eq("payment_id", paymentId)
    .eq("doc_kind", "receipt")
    .order("issued_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (existing?.id) {
    return { id: existing.id, docNumber: existing.doc_number as string, reused: true };
  }

  const { data: lead, error: leadErr } = await supabase
    .from("leads")
    .select(
      "id, name, phone, address, consumer_number, won_system_size_kw, won_panel_name, won_inverter_company, won_token_amount, won_pre_dispatch_amount, won_final_amount"
    )
    .eq("id", payment.lead_id)
    .eq("company_id", profile.company_id)
    .single();

  if (leadErr || !lead) throw new Error("Customer not found");

  const payload: PaymentDocPayload = {
    customerName: lead.name,
    customerPhone: lead.phone,
    customerAddress: lead.address ?? null,
    consumerNumber: lead.consumer_number ?? null,
    milestone: payment.milestone as PaymentMilestone,
    milestoneLabel: milestoneLabel(payment.milestone),
    amount: Number(payment.amount) || 0,
    method: payment.method,
    transactionId: payment.transaction_id,
    paidAt: payment.paid_at,
    bankReference: payment.bank_reference,
    systemSizeKw: lead.won_system_size_kw != null ? Number(lead.won_system_size_kw) : null,
    panelName: lead.won_panel_name,
    inverterCompany: lead.won_inverter_company,
    projectTotal:
      (Number(lead.won_token_amount) || 0) +
      (Number(lead.won_pre_dispatch_amount) || 0) +
      (Number(lead.won_final_amount) || 0),
    note: payment.notes,
  };

  let docNumber: string;
  try {
    docNumber = await nextDocNumber(profile.company_id, "receipt");
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (schemaMissing(msg)) {
      throw new Error(
        "Database is missing payment_documents. Run supabase/migrations/092_payment_documents.sql."
      );
    }
    throw err;
  }

  const { data: doc, error } = await supabase
    .from("payment_documents")
    .insert({
      company_id: profile.company_id,
      lead_id: lead.id,
      payment_id: payment.id,
      doc_kind: "receipt",
      doc_number: docNumber,
      payload,
      created_by: profile.id,
    })
    .select("id, doc_number")
    .single();

  if (error || !doc) {
    if (schemaMissing(error?.message ?? "")) {
      throw new Error(
        "Database is missing payment_documents. Run supabase/migrations/092_payment_documents.sql."
      );
    }
    throw new Error(error?.message ?? "Could not issue receipt");
  }

  await logAuditEvent({
    companyId: profile.company_id,
    leadId: lead.id,
    actorId: profile.id,
    eventType: "payment_receipt_issued",
    entityType: "payment_document",
    entityId: doc.id,
    metadata: { doc_number: doc.doc_number, payment_id: payment.id },
  });

  revalidatePath(`/leads/${lead.id}`);
  revalidatePath("/payments");
  return { id: doc.id, docNumber: doc.doc_number as string, reused: false };
}

export async function issueTaxInvoice(leadId: string) {
  const profile = await requireAuth();
  if (!(await canIssueDocs(profile))) {
    throw new Error("Missing authority to issue tax invoices");
  }

  const supabase = await createClient();
  const { data: lead, error: leadErr } = await supabase
    .from("leads")
    .select(
      "id, name, phone, address, consumer_number, won_system_size_kw, won_panel_name, won_inverter_company, won_token_amount, won_pre_dispatch_amount, won_final_amount, accepted_quotation_id"
    )
    .eq("id", leadId)
    .eq("company_id", profile.company_id)
    .single();

  if (leadErr || !lead) throw new Error("Customer not found");

  const { data: existing } = await supabase
    .from("payment_documents")
    .select("id, doc_number")
    .eq("lead_id", leadId)
    .eq("doc_kind", "tax_invoice")
    .order("issued_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (existing?.id) {
    return { id: existing.id, docNumber: existing.doc_number as string, reused: true };
  }

  let quoteTotal: number | null = null;
  if (lead.accepted_quotation_id) {
    const { data: quote } = await supabase
      .from("quotations")
      .select("grand_total")
      .eq("id", lead.accepted_quotation_id)
      .maybeSingle();
    if (quote?.grand_total != null) quoteTotal = Number(quote.grand_total);
  }

  const wonPlan =
    (Number(lead.won_token_amount) || 0) +
    (Number(lead.won_pre_dispatch_amount) || 0) +
    (Number(lead.won_final_amount) || 0);

  const amount = quoteTotal && quoteTotal > 0 ? quoteTotal : wonPlan;

  const payload: PaymentDocPayload = {
    customerName: lead.name,
    customerPhone: lead.phone,
    customerAddress: lead.address ?? null,
    consumerNumber: lead.consumer_number ?? null,
    amount,
    systemSizeKw: lead.won_system_size_kw != null ? Number(lead.won_system_size_kw) : null,
    panelName: lead.won_panel_name,
    inverterCompany: lead.won_inverter_company,
    projectTotal: amount,
    note: "GST as applicable / as per quotation. Amount is the project total snapshot.",
  };

  let docNumber: string;
  try {
    docNumber = await nextDocNumber(profile.company_id, "tax_invoice");
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (schemaMissing(msg)) {
      throw new Error(
        "Database is missing payment_documents. Run supabase/migrations/092_payment_documents.sql."
      );
    }
    throw err;
  }

  const { data: doc, error } = await supabase
    .from("payment_documents")
    .insert({
      company_id: profile.company_id,
      lead_id: lead.id,
      payment_id: null,
      doc_kind: "tax_invoice",
      doc_number: docNumber,
      payload,
      created_by: profile.id,
    })
    .select("id, doc_number")
    .single();

  if (error || !doc) {
    if (schemaMissing(error?.message ?? "")) {
      throw new Error(
        "Database is missing payment_documents. Run supabase/migrations/092_payment_documents.sql."
      );
    }
    throw new Error(error?.message ?? "Could not issue tax invoice");
  }

  await logAuditEvent({
    companyId: profile.company_id,
    leadId: lead.id,
    actorId: profile.id,
    eventType: "tax_invoice_issued",
    entityType: "payment_document",
    entityId: doc.id,
    metadata: { doc_number: doc.doc_number },
  });

  revalidatePath(`/leads/${lead.id}`);
  return { id: doc.id, docNumber: doc.doc_number as string, reused: false };
}

export async function getPaymentDocument(docId: string) {
  await requireAuth();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("payment_documents")
    .select("*")
    .eq("id", docId)
    .single();
  if (error || !data) throw new Error("Document not found");
  return data as {
    id: string;
    company_id: string;
    lead_id: string;
    payment_id: string | null;
    doc_kind: PaymentDocKind;
    doc_number: string;
    issued_at: string;
    payload: PaymentDocPayload;
  };
}

export async function listPaymentDocumentsForLead(leadId: string) {
  await requireAuth();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("payment_documents")
    .select("id, doc_kind, doc_number, issued_at, payment_id")
    .eq("lead_id", leadId)
    .order("issued_at", { ascending: false });
  if (error) {
    if (schemaMissing(error.message)) return [];
    throw new Error(error.message);
  }
  return data ?? [];
}

export async function findReceiptForPayment(paymentId: string) {
  await requireAuth();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("payment_documents")
    .select("id, doc_number")
    .eq("payment_id", paymentId)
    .eq("doc_kind", "receipt")
    .order("issued_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) {
    if (schemaMissing(error.message)) return null;
    throw new Error(error.message);
  }
  return data;
}

const ensureSchema = z.string().uuid();
void ensureSchema;
