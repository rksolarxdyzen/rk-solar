import Link from "next/link";
import { listSalesInvoices } from "@/actions/invoices";
import { Button } from "@/components/ui/button";
import { requireAuth, hasAuthority } from "@/lib/auth";

export const dynamic = "force-dynamic";

function money(n: number) {
  return `₹${Number(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export default async function InvoicesPage() {
  const profile = await requireAuth();
  const canManage =
    (await hasAuthority(profile.id, "manage_invoices")) ||
    (await hasAuthority(profile.id, "full_access"));
  const canView =
    canManage ||
    (await hasAuthority(profile.id, "view_invoices"));

  if (!canView) {
    return (
      <div className="p-6">
        <h1 className="text-xl font-semibold">Invoices</h1>
        <p className="mt-2 text-sm text-[var(--text-muted)]">You do not have access to invoices.</p>
      </div>
    );
  }

  const rows = await listSalesInvoices();

  return (
    <div className="mx-auto max-w-5xl space-y-4 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-[var(--text-dark)]">Invoices</h1>
          <p className="text-sm text-[var(--text-muted)]">Create and print tax invoices.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {(await hasAuthority(profile.id, "manage_settings")) ||
          (await hasAuthority(profile.id, "full_access")) ? (
            <Link href="/settings/invoices">
              <Button type="button" size="sm" variant="secondary">
                Numbering settings
              </Button>
            </Link>
          ) : null}
          {canManage ? (
            <Link href="/invoices/new">
              <Button type="button" size="sm">
                New invoice
              </Button>
            </Link>
          ) : null}
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-[var(--border)] bg-white">
        <table className="min-w-full text-sm">
          <thead className="bg-[var(--surface-muted)] text-left">
            <tr>
              <th className="px-3 py-2">Number</th>
              <th className="px-3 py-2">Date</th>
              <th className="px-3 py-2">Buyer</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2 text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-3 py-8 text-center text-[var(--text-muted)]">
                  No invoices yet.
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.id} className="border-t border-[var(--border)]">
                  <td className="px-3 py-2">
                    <Link className="font-medium text-[var(--primary)] hover:underline" href={`/invoices/${row.id}`}>
                      {row.invoice_no || "Draft"}
                    </Link>
                  </td>
                  <td className="px-3 py-2">{row.invoice_date}</td>
                  <td className="px-3 py-2">{row.buyer_name}</td>
                  <td className="px-3 py-2 capitalize">{row.status}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{money(row.grand_total)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
