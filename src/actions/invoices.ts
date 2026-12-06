"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireAuth, hasAuthority } from "@/lib/auth";
import { amountInWordsInr } from "@/lib/invoices/amount-in-words";
import {
  computeInvoiceLine,
  computeInvoiceTotals,
  type InvoiceLineInput,
} from "@/lib/invoices/gst";
import {
  allocateInvoiceNumberFromSettings,
  isNumberingFormat,
  periodKeyForFormat,
  resolveInvoiceNumberingFormat,
  type NumberingFormat,
} from "@/lib/invoices/numbering";

const lineSchema = z.object({
  description: z.string().trim().min(1).max(500),
  hsn_sac: z.string().trim().max(16).optional(),
  qty: z.coerce.number().positive(),
  unit: z.string().trim().max(24).optional(),
  rate: z.coerce.number().min(0),
  gst_rate: z.coerce.number().min(0).max(28),
});

const saveSchema = z.object({
  id: z.string().uuid().optional(),
  invoice_date: z.string().min(8),
  lead_id: z.string().uuid().nullable().optional(),
  buyer_name: z.string().trim().min(1).max(160),
  buyer_address: z.string().trim().max(2000).optional(),
  buyer_phone: z.string().trim().max(40).optional(),
  buyer_gstin: z.string().trim().max(20).optional(),
  buyer_state: z.string().trim().max(80).optional(),
  notes: z.string().trim().max(2000).optional(),
  show_stamp: z.boolean().optional(),
  lines: z.array(lineSchema).min(1),
});

export type SalesInvoiceRow = {
  id: string;
  invoice_no: string | null;
  invoice_date: string;
  status: "draft" | "issued" | "void";
  lead_id: string | null;
  buyer_name: string;
  buyer_address: string | null;
  buyer_phone: string | null;
  buyer_gstin: string | null;
  buyer_state: string | null;
  notes: string | null;
  taxable_total: number;
  cgst_total: number;
  sgst_total: number;
  igst_total: number;
  grand_total: number;
  amount_in_words: string | null;
  show_stamp: boolean;
  created_at: string;
  issued_at: string | null;
  voided_at: string | null;
};

export type SalesInvoiceLineRow = {
  id: string;
  sort_order: number;
  description: string;
  hsn_sac: string | null;
  qty: number;
  unit: string | null;
  rate: number;
  taxable_amount: number;
  gst_rate: number;
  cgst_amount: number;
  sgst_amount: number;
  igst_amount: number;
  line_total: number;
};

export type InvoiceCompanySettings = {
  invoice_prefix: string;
  invoice_numbering_format: NumberingFormat;
  invoice_next_number: number;
  invoice_number_padding: number;
  invoice_numbering_period: string | null;
  seller_name: string;
  seller_address: string;
  seller_gstin: string;
  seller_phone: string;
  seller_email: string;
  bank_account_name: string;
  bank_name: string;
  bank_account_number: string;
  bank_ifsc: string;
  bank_branch: string;
};

async function requireInvoiceView() {
  const profile = await requireAuth();
  const ok =
    (await hasAuthority(profile.id, "view_invoices")) ||
    (await hasAuthority(profile.id, "manage_invoices")) ||
    (await hasAuthority(profile.id, "full_access"));
  if (!ok) throw new Error("You do not have permission to view invoices.");
  return { profile, supabase: await createClient(), companyId: profile.company_id };
}

async function requireInvoiceManage() {
  const profile = await requireAuth();
  const ok =
    (await hasAuthority(profile.id, "manage_invoices")) ||
    (await hasAuthority(profile.id, "full_access"));
  if (!ok) throw new Error("You do not have permission to manage invoices.");
  return { profile, supabase: await createClient(), companyId: profile.company_id };
}

async function requireInvoiceSettings() {
  const profile = await requireAuth();
  const ok =
    (await hasAuthority(profile.id, "manage_settings")) ||
    (await hasAuthority(profile.id, "manage_invoices")) ||
    (await hasAuthority(profile.id, "full_access"));
  if (!ok) throw new Error("You do not have permission to change invoice numbering.");
  return { profile, supabase: await createClient(), companyId: profile.company_id };
}

function revalidateInvoicePaths(id?: string) {
  revalidatePath("/invoices");
  revalidatePath("/settings/invoices");
  if (id) {
    revalidatePath(`/invoices/${id}`);
    revalidatePath(`/invoices/${id}/print`);
  }
}

export async function listSalesInvoices(limit = 100): Promise<SalesInvoiceRow[]> {
  const { supabase, companyId } = await requireInvoiceView();
  const { data, error } = await supabase
    .from("sales_invoices")
    .select(
      "id, invoice_no, invoice_date, status, lead_id, buyer_name, buyer_address, buyer_phone, buyer_gstin, buyer_state, notes, taxable_total, cgst_total, sgst_total, igst_total, grand_total, amount_in_words, show_stamp, created_at, issued_at, voided_at"
    )
    .eq("company_id", companyId)
    .order("created_at", { ascending: false })
    .limit(Math.min(200, Math.max(1, limit)));
  if (error) throw new Error(error.message);
  return (data ?? []) as SalesInvoiceRow[];
}

export async function getSalesInvoice(id: string): Promise<{
  invoice: SalesInvoiceRow;
  lines: SalesInvoiceLineRow[];
  settings: InvoiceCompanySettings;
}> {
  const { supabase, companyId } = await requireInvoiceView();
  const { data: invoice, error } = await supabase
    .from("sales_invoices")
    .select(
      "id, invoice_no, invoice_date, status, lead_id, buyer_name, buyer_address, buyer_phone, buyer_gstin, buyer_state, notes, taxable_total, cgst_total, sgst_total, igst_total, grand_total, amount_in_words, show_stamp, created_at, issued_at, voided_at"
    )
    .eq("id", id)
    .eq("company_id", companyId)
    .single();
  if (error || !invoice) throw new Error(error?.message || "Invoice not found");

  const { data: lines, error: lineErr } = await supabase
    .from("sales_invoice_lines")
    .select(
      "id, sort_order, description, hsn_sac, qty, unit, rate, taxable_amount, gst_rate, cgst_amount, sgst_amount, igst_amount, line_total"
    )
    .eq("invoice_id", id)
    .order("sort_order", { ascending: true });
  if (lineErr) throw new Error(lineErr.message);

  const settings = await loadInvoiceSettingsInternal(supabase, companyId);
  return {
    invoice: invoice as SalesInvoiceRow,
    lines: (lines ?? []) as SalesInvoiceLineRow[],
    settings,
  };
}

async function loadInvoiceSettingsInternal(
  supabase: Awaited<ReturnType<typeof createClient>>,
  companyId: string
): Promise<InvoiceCompanySettings> {
  const { data, error } = await supabase
    .from("invoice_company_settings")
    .select("*")
    .eq("company_id", companyId)
    .maybeSingle();
  if (error) throw new Error(error.message);

  if (!data) {
    const { error: upsertErr } = await supabase.from("invoice_company_settings").upsert({
      company_id: companyId,
      invoice_prefix: "RKB",
      invoice_numbering_format: "prefix_slash_year_seq",
      seller_name: "RK Bhabhor",
      seller_address: "",
      updated_at: new Date().toISOString(),
    });
    if (upsertErr) throw new Error(upsertErr.message);
    return loadInvoiceSettingsInternal(supabase, companyId);
  }

  return {
    invoice_prefix: data.invoice_prefix?.trim() || "RKB",
    invoice_numbering_format: resolveInvoiceNumberingFormat(data),
    invoice_next_number: Math.max(1, Number(data.invoice_next_number ?? 1)),
    invoice_number_padding: Math.min(6, Math.max(3, Number(data.invoice_number_padding ?? 4))),
    invoice_numbering_period: data.invoice_numbering_period ?? null,
    seller_name: data.seller_name?.trim() || "RK Bhabhor",
    seller_address: data.seller_address?.trim() || "",
    seller_gstin: data.seller_gstin?.trim() || "",
    seller_phone: data.seller_phone?.trim() || "",
    seller_email: data.seller_email?.trim() || "",
    bank_account_name: data.bank_account_name?.trim() || "",
    bank_name: data.bank_name?.trim() || "",
    bank_account_number: data.bank_account_number?.trim() || "",
    bank_ifsc: data.bank_ifsc?.trim() || "",
    bank_branch: data.bank_branch?.trim() || "",
  };
}

export async function getInvoiceNumberingSettings(): Promise<InvoiceCompanySettings> {
  const { supabase, companyId } = await requireInvoiceSettings();
  return loadInvoiceSettingsInternal(supabase, companyId);
}

export async function peekNextInvoiceNumber(): Promise<string> {
  const { supabase, companyId } = await requireInvoiceManage();
  const settings = await loadInvoiceSettingsInternal(supabase, companyId);
  return allocateInvoiceNumberFromSettings(settings).invoiceNo;
}

export async function saveInvoiceNumberingSettings(input: {
  prefix: string;
  format: string;
  nextNumber: number;
  padding: number;
  seller_name?: string;
  seller_address?: string;
  seller_gstin?: string;
  seller_phone?: string;
  seller_email?: string;
  bank_account_name?: string;
  bank_name?: string;
  bank_account_number?: string;
  bank_ifsc?: string;
  bank_branch?: string;
}) {
  const { supabase, companyId } = await requireInvoiceSettings();
  if (!isNumberingFormat(input.format)) throw new Error("Invalid numbering format");

  const format = input.format as NumberingFormat;
  const prefix = input.prefix.trim() || "RKB";
  const nextNumber = Math.max(1, Math.floor(Number(input.nextNumber) || 1));
  const padding = Math.min(6, Math.max(3, Math.floor(Number(input.padding) || 4)));
  const period = periodKeyForFormat(format);

  const { error } = await supabase.from("invoice_company_settings").upsert({
    company_id: companyId,
    invoice_prefix: prefix.slice(0, 24),
    invoice_next_number: nextNumber,
    invoice_number_padding: padding,
    invoice_numbering_format: format,
    invoice_numbering_period: period,
    seller_name: (input.seller_name ?? "").trim().slice(0, 160) || "RK Bhabhor",
    seller_address: (input.seller_address ?? "").trim(),
    seller_gstin: (input.seller_gstin ?? "").trim().slice(0, 20),
    seller_phone: (input.seller_phone ?? "").trim().slice(0, 40),
    seller_email: (input.seller_email ?? "").trim().slice(0, 120),
    bank_account_name: (input.bank_account_name ?? "").trim().slice(0, 160),
    bank_name: (input.bank_name ?? "").trim().slice(0, 120),
    bank_account_number: (input.bank_account_number ?? "").trim().slice(0, 40),
    bank_ifsc: (input.bank_ifsc ?? "").trim().slice(0, 20),
    bank_branch: (input.bank_branch ?? "").trim().slice(0, 120),
    updated_at: new Date().toISOString(),
  });
  if (error) throw new Error(error.message);
  revalidateInvoicePaths();
  return { ok: true as const };
}

export async function saveSalesInvoiceDraft(raw: z.infer<typeof saveSchema>) {
  const { profile, supabase, companyId } = await requireInvoiceManage();
  const parsed = saveSchema.parse(raw);
  const computed = parsed.lines.map((line, i) =>
    computeInvoiceLine(line as InvoiceLineInput, i)
  );
  const totals = computeInvoiceTotals(computed);
  const words = amountInWordsInr(totals.grand_total);

  const header = {
    company_id: companyId,
    invoice_date: parsed.invoice_date,
    lead_id: parsed.lead_id || null,
    buyer_name: parsed.buyer_name,
    buyer_address: parsed.buyer_address || null,
    buyer_phone: parsed.buyer_phone || null,
    buyer_gstin: parsed.buyer_gstin || null,
    buyer_state: parsed.buyer_state || "Gujarat",
    notes: parsed.notes || null,
    show_stamp: parsed.show_stamp ?? true,
    taxable_total: totals.taxable_total,
    cgst_total: totals.cgst_total,
    sgst_total: totals.sgst_total,
    igst_total: totals.igst_total,
    grand_total: totals.grand_total,
    amount_in_words: words,
    updated_at: new Date().toISOString(),
  };

  let invoiceId = parsed.id;

  if (invoiceId) {
    const { data: existing, error: exErr } = await supabase
      .from("sales_invoices")
      .select("id, status")
      .eq("id", invoiceId)
      .eq("company_id", companyId)
      .single();
    if (exErr || !existing) throw new Error(exErr?.message || "Invoice not found");
    if (existing.status !== "draft") throw new Error("Only draft invoices can be edited.");

    const { error: upErr } = await supabase
      .from("sales_invoices")
      .update(header)
      .eq("id", invoiceId)
      .eq("company_id", companyId);
    if (upErr) throw new Error(upErr.message);

    const { error: delErr } = await supabase
      .from("sales_invoice_lines")
      .delete()
      .eq("invoice_id", invoiceId);
    if (delErr) throw new Error(delErr.message);
  } else {
    const { data: created, error: insErr } = await supabase
      .from("sales_invoices")
      .insert({
        ...header,
        status: "draft",
        created_by: profile.id,
      })
      .select("id")
      .single();
    if (insErr || !created) throw new Error(insErr?.message || "Failed to create invoice");
    invoiceId = created.id;
  }

  const lineRows = computed.map((line) => ({
    invoice_id: invoiceId!,
    sort_order: line.sort_order,
    description: line.description,
    hsn_sac: line.hsn_sac || null,
    qty: line.qty,
    unit: line.unit,
    rate: line.rate,
    taxable_amount: line.taxable_amount,
    gst_rate: line.gst_rate,
    cgst_amount: line.cgst_amount,
    sgst_amount: line.sgst_amount,
    igst_amount: line.igst_amount,
    line_total: line.line_total,
  }));

  const { error: lineInsErr } = await supabase.from("sales_invoice_lines").insert(lineRows);
  if (lineInsErr) throw new Error(lineInsErr.message);

  revalidateInvoicePaths(invoiceId);
  return { id: invoiceId! };
}

export async function issueSalesInvoice(id: string) {
  const { supabase, companyId } = await requireInvoiceManage();

  const { data: invoice, error } = await supabase
    .from("sales_invoices")
    .select("id, status, invoice_no")
    .eq("id", id)
    .eq("company_id", companyId)
    .single();
  if (error || !invoice) throw new Error(error?.message || "Invoice not found");
  if (invoice.status !== "draft") throw new Error("Only draft invoices can be issued.");

  const { data: invoiceNo, error: allocErr } = await supabase.rpc(
    "allocate_next_invoice_number"
  );
  if (allocErr) throw new Error(allocErr.message || "Failed to allocate invoice number");
  if (typeof invoiceNo !== "string" || !invoiceNo.trim()) {
    throw new Error("Failed to allocate invoice number");
  }

  const { error: upErr } = await supabase
    .from("sales_invoices")
    .update({
      status: "issued",
      invoice_no: invoiceNo,
      issued_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .eq("company_id", companyId)
    .eq("status", "draft");
  if (upErr) throw new Error(upErr.message);

  revalidateInvoicePaths(id);
  return { invoice_no: invoiceNo };
}

export async function voidSalesInvoice(id: string) {
  const { supabase, companyId } = await requireInvoiceManage();
  const { data: invoice, error } = await supabase
    .from("sales_invoices")
    .select("id, status")
    .eq("id", id)
    .eq("company_id", companyId)
    .single();
  if (error || !invoice) throw new Error(error?.message || "Invoice not found");
  if (invoice.status !== "issued") throw new Error("Only issued invoices can be voided.");

  const { error: upErr } = await supabase
    .from("sales_invoices")
    .update({
      status: "void",
      voided_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .eq("company_id", companyId);
  if (upErr) throw new Error(upErr.message);
  revalidateInvoicePaths(id);
  return { ok: true as const };
}

export async function searchInvoiceLeads(query: string) {
  const { supabase, companyId } = await requireInvoiceManage();
  const q = query.trim();
  if (q.length < 2) return [] as Array<{ id: string; name: string; phone: string | null; address: string | null; city: string | null }>;

  const { data, error } = await supabase
    .from("leads")
    .select("id, name, phone, address, city")
    .eq("company_id", companyId)
    .or(`name.ilike.%${q}%,phone.ilike.%${q}%`)
    .order("updated_at", { ascending: false })
    .limit(15);
  if (error) throw new Error(error.message);
  return data ?? [];
}
