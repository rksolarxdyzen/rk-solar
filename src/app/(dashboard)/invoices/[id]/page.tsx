import Link from "next/link";
import { notFound } from "next/navigation";
import { getSalesInvoice } from "@/actions/invoices";
import { InvoiceDetailActions } from "@/components/invoices/invoice-detail-actions";
import { TaxInvoiceDocument, TAX_INVOICE_CSS } from "@/components/invoices/tax-invoice-document";
import { requireAuth, hasAuthority } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function InvoiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const profile = await requireAuth();
  const canManage =
    (await hasAuthority(profile.id, "manage_invoices")) ||
    (await hasAuthority(profile.id, "full_access"));

  const data = await getSalesInvoice(id).catch(() => null);
  if (!data) notFound();

  return (
    <div className="mx-auto max-w-5xl space-y-4 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">
            {data.invoice.invoice_no || "Draft invoice"}
          </h1>
          <p className="text-sm capitalize text-[var(--text-muted)]">{data.invoice.status}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/invoices" className="text-sm text-[var(--primary)] hover:underline">
            All invoices
          </Link>
          <InvoiceDetailActions id={id} status={data.invoice.status} canManage={canManage} />
        </div>
      </div>
      <style dangerouslySetInnerHTML={{ __html: TAX_INVOICE_CSS }} />
      <TaxInvoiceDocument invoice={data.invoice} lines={data.lines} settings={data.settings} />
    </div>
  );
}
