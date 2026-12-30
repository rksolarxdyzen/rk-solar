import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLead } from "@/actions/leads";
import {
  ModelAgreementDocument,
  MODEL_AGREEMENT_CSS,
} from "@/components/agreements/model-agreement-document";
import { ModelAgreementToolbar } from "@/components/agreements/model-agreement-toolbar";
import {
  MODEL_AGREEMENT_VENDOR_FALLBACK_NAME,
  buildModelAgreementFields,
  canDownloadModelAgreement,
  modelAgreementPrintTitle,
  type ModelAgreementQuoteInput,
  type ModelAgreementVendor,
} from "@/lib/agreements/model-agreement";
import { resolveQuotationTemplate } from "@/lib/quotations/quotation-print";
import { createClient } from "@/lib/supabase/server";
import type { LeadWithRelations } from "@/lib/domain/types";

export const dynamic = "force-dynamic";

const TOOLBAR_CSS = `
.qp-toolbar { position: sticky; top: 0; z-index: 50; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 20px; background: #1e3970; color: #fff; font-size: 13px; }
.qp-toolbar strong { color: #e87a1a; }
.qp-toolbar-actions { display: flex; gap: 8px; }
.qp-btn-ghost { display: inline-flex; align-items: center; border-radius: 8px; border: 1px solid rgba(255,255,255,.25); padding: 6px 14px; color: #fff; text-decoration: none; font-weight: 600; background: transparent; cursor: pointer; font: inherit; }
.qp-btn-ghost:hover { background: rgba(255,255,255,.1); }
.qp-btn-print { display: inline-flex; align-items: center; border-radius: 8px; border: none; background: #e87a1a; padding: 6px 14px; color: #1e3970; font-weight: 700; cursor: pointer; }
.qp-btn-print:hover { background: #c96612; }
.ma-missing { margin: 6px 0 0; color: #ffd7b0; font-weight: 600; }
`;

const QUOTE_COLS =
  "id, quotation_no, template_kind, module_type_name, module_company_name, module_capacity_label, panel_count, inverter_type_name, inverter_size_label, system_size_kw, created_at";

async function loadQuote(lead: LeadWithRelations): Promise<ModelAgreementQuoteInput | null> {
  try {
    const supabase = await createClient();
    if (lead.accepted_quotation_id) {
      const { data } = await supabase
        .from("quotations")
        .select(QUOTE_COLS)
        .eq("id", lead.accepted_quotation_id)
        .eq("company_id", lead.company_id)
        .maybeSingle();
      if (data && data.template_kind !== "non_solar") {
        return data as ModelAgreementQuoteInput;
      }
    }
    const { data } = await supabase
      .from("quotations")
      .select(QUOTE_COLS)
      .eq("lead_id", lead.id)
      .eq("company_id", lead.company_id)
      .neq("template_kind", "non_solar")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    return (data as ModelAgreementQuoteInput | null) ?? null;
  } catch {
    return null;
  }
}

async function loadVendor(companyId: string): Promise<ModelAgreementVendor> {
  try {
    const supabase = await createClient();
    const { data: settings } = await supabase
      .from("quotation_company_settings")
      .select(
        "quotation_template, quotation_terms, quotation_notes_footer, from_name, from_phone"
      )
      .eq("company_id", companyId)
      .maybeSingle();
    const template = resolveQuotationTemplate(settings);
    return {
      name:
        settings?.from_name?.trim() || MODEL_AGREEMENT_VENDOR_FALLBACK_NAME,
      registeredOffice: template.companyAddress?.trim() || "",
      phone: template.companyPhone?.trim() || settings?.from_phone?.trim() || "",
    };
  } catch {
    return {
      name: MODEL_AGREEMENT_VENDOR_FALLBACK_NAME,
      registeredOffice: "",
      phone: "",
    };
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  try {
    const lead = await getLead(id);
    const fields = buildModelAgreementFields(lead, null, {
      name: MODEL_AGREEMENT_VENDOR_FALLBACK_NAME,
      registeredOffice: "",
      phone: "",
    });
    return { title: modelAgreementPrintTitle(fields) };
  } catch {
    return { title: "Model Agreement" };
  }
}

export default async function LeadModelAgreementPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ print?: string }>;
}) {
  const { id } = await params;
  const { print } = await searchParams;

  const lead = await getLead(id).catch(() => null);
  if (!lead) notFound();
  if (!canDownloadModelAgreement(lead)) notFound();
  if (!lead.name?.trim()) notFound();

  const [quote, vendor] = await Promise.all([
    loadQuote(lead),
    loadVendor(lead.company_id),
  ]);
  const fields = buildModelAgreementFields(lead, quote, vendor);
  const title = modelAgreementPrintTitle(fields);

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: MODEL_AGREEMENT_CSS + TOOLBAR_CSS }} />
      <ModelAgreementToolbar
        title={title}
        backHref={`/leads/${id}`}
        autoPrint={print === "1"}
        missing={fields.missing}
      />
      <ModelAgreementDocument fields={fields} />
    </>
  );
}
