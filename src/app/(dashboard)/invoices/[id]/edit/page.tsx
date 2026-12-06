import Link from "next/link";
import { notFound } from "next/navigation";
import { getSalesInvoice, peekNextInvoiceNumber } from "@/actions/invoices";
import { InvoiceForm } from "@/components/invoices/invoice-form";
import { requireAuth, hasAuthority } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function EditInvoicePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const profile = await requireAuth();
  const canManage =
    (await hasAuthority(profile.id, "manage_invoices")) ||
    (await hasAuthority(profile.id, "full_access"));
  if (!canManage) notFound();

  const data = await getSalesInvoice(id).catch(() => null);
  if (!data) notFound();
  if (data.invoice.status !== "draft") notFound();

  const peekNumber = await peekNextInvoiceNumber().catch(() => "");

  return (
    <div className="mx-auto max-w-5xl space-y-4 p-4 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-semibold">Edit draft invoice</h1>
        <Link href={`/invoices/${id}`} className="text-sm text-[var(--primary)] hover:underline">
          Cancel
        </Link>
      </div>
      <InvoiceForm invoice={data.invoice} lines={data.lines} peekNumber={peekNumber} />
    </div>
  );
}
