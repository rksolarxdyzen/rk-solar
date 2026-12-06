import Link from "next/link";
import { notFound } from "next/navigation";
import { getInvoiceNumberingSettings } from "@/actions/invoices";
import { InvoiceNumberingSettingsForm } from "@/components/invoices/invoice-numbering-settings-form";
import { requireAuth, hasAuthority } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function InvoiceSettingsPage() {
  const profile = await requireAuth();
  const allowed =
    (await hasAuthority(profile.id, "manage_settings")) ||
    (await hasAuthority(profile.id, "full_access"));
  if (!allowed) notFound();

  const settings = await getInvoiceNumberingSettings();

  return (
    <div className="mx-auto max-w-3xl space-y-4 p-4 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">Invoice settings</h1>
          <p className="text-sm text-[var(--text-muted)]">
            Numbering series, seller identity, and bank lines on tax invoices.
          </p>
        </div>
        <Link href="/invoices" className="text-sm text-[var(--primary)] hover:underline">
          Invoices
        </Link>
      </div>
      <InvoiceNumberingSettingsForm initial={settings} />
    </div>
  );
}
