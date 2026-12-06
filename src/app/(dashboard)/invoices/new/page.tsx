import Link from "next/link";
import { notFound } from "next/navigation";
import { peekNextInvoiceNumber } from "@/actions/invoices";
import { InvoiceForm } from "@/components/invoices/invoice-form";
import { requireAuth, hasAuthority } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function NewInvoicePage() {
  const profile = await requireAuth();
  const canManage =
    (await hasAuthority(profile.id, "manage_invoices")) ||
    (await hasAuthority(profile.id, "full_access"));
  if (!canManage) notFound();

  const peekNumber = await peekNextInvoiceNumber().catch(() => "");

  return (
    <div className="mx-auto max-w-5xl space-y-4 p-4 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">New invoice</h1>
          <p className="text-sm text-[var(--text-muted)]">Draft first; number is assigned on issue.</p>
        </div>
        <Link href="/invoices" className="text-sm text-[var(--primary)] hover:underline">
          Back to list
        </Link>
      </div>
      <InvoiceForm peekNumber={peekNumber} />
    </div>
  );
}
