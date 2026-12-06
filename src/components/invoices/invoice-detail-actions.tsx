"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { issueSalesInvoice, voidSalesInvoice } from "@/actions/invoices";

export function InvoiceDetailActions({
  id,
  status,
  canManage,
}: {
  id: string;
  status: "draft" | "issued" | "void";
  canManage: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function issue() {
    setError(null);
    startTransition(async () => {
      try {
        await issueSalesInvoice(id);
        router.refresh();
      } catch (e) {
        setError(e instanceof Error ? e.message : "Issue failed");
      }
    });
  }

  function voidInv() {
    if (!window.confirm("Void this issued invoice? The number is kept.")) return;
    setError(null);
    startTransition(async () => {
      try {
        await voidSalesInvoice(id);
        router.refresh();
      } catch (e) {
        setError(e instanceof Error ? e.message : "Void failed");
      }
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Link href={`/invoices/${id}/print`} target="_blank">
        <Button type="button" size="sm" variant="secondary">
          Print / PDF
        </Button>
      </Link>
      {canManage && status === "draft" ? (
        <>
          <Link href={`/invoices/${id}/edit`}>
            <Button type="button" size="sm" variant="secondary">
              Edit
            </Button>
          </Link>
          <Button type="button" size="sm" disabled={pending} onClick={issue}>
            Issue
          </Button>
        </>
      ) : null}
      {canManage && status === "issued" ? (
        <Button type="button" size="sm" variant="ghost" disabled={pending} onClick={voidInv}>
          Void
        </Button>
      ) : null}
      {error ? <span className="text-sm text-red-600">{error}</span> : null}
    </div>
  );
}
