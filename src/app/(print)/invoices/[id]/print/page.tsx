import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSalesInvoice } from "@/actions/invoices";
import { InvoicePrintToolbar } from "@/components/invoices/invoice-print-toolbar";
import { TaxInvoiceDocument, TAX_INVOICE_CSS } from "@/components/invoices/tax-invoice-document";

export const dynamic = "force-dynamic";

const TOOLBAR_CSS = `
.qp-toolbar { position: sticky; top: 0; z-index: 50; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 20px; background: #1E3A5F; color: #fff; font-size: 13px; }
.qp-toolbar strong { color: #E85A20; }
.qp-toolbar-actions { display: flex; gap: 8px; }
.qp-btn-ghost { display: inline-flex; align-items: center; border-radius: 8px; border: 1px solid rgba(255,255,255,.25); padding: 6px 14px; color: #fff; text-decoration: none; font-weight: 600; background: transparent; cursor: pointer; font: inherit; }
.qp-btn-ghost:hover { background: rgba(255,255,255,.1); }
.qp-btn-print { display: inline-flex; align-items: center; border-radius: 8px; border: none; background: #E85A20; padding: 6px 14px; color: #1E3A5F; font-weight: 700; cursor: pointer; }
.qp-btn-print:hover { background: #d9581c; }
`;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  try {
    const data = await getSalesInvoice(id);
    return { title: `Invoice-${data.invoice.invoice_no || "DRAFT"}` };
  } catch {
    return { title: "Invoice" };
  }
}

export default async function InvoicePrintPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const data = await getSalesInvoice(id).catch(() => null);
  if (!data) notFound();

  const title = data.invoice.invoice_no || "DRAFT";

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: TAX_INVOICE_CSS + TOOLBAR_CSS }} />
      <InvoicePrintToolbar title={title} backHref={`/invoices/${id}`} />
      <TaxInvoiceDocument invoice={data.invoice} lines={data.lines} settings={data.settings} />
    </>
  );
}
