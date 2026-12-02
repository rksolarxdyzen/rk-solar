"use client";

import { useEffect, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import {
  findReceiptForPayment,
  issuePaymentReceipt,
  issueTaxInvoice,
  listPaymentDocumentsForLead,
} from "@/actions/payment-documents";

export function PaymentReceiptButton({
  paymentId,
  canIssue,
  verified,
}: {
  paymentId: string;
  canIssue: boolean;
  verified: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [docId, setDocId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    findReceiptForPayment(paymentId)
      .then((row) => {
        if (!cancelled && row?.id) setDocId(row.id);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [paymentId]);

  if (!canIssue && !docId) return null;

  return (
    <div className="flex flex-col items-end gap-1">
      {docId ? (
        <a
          href={`/payments/documents/${docId}/print`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-8 items-center rounded-lg border border-[var(--border)] bg-white px-2.5 py-1 text-xs font-semibold text-[var(--text-body)] hover:bg-[var(--bg)]"
        >
          Open receipt
        </a>
      ) : canIssue ? (
        <Button
          type="button"
          size="sm"
          variant="secondary"
          disabled={pending}
          title={
            !verified
              ? "Official receipts prefer verified payments (Admin may still issue)"
              : undefined
          }
          onClick={() =>
            startTransition(async () => {
              setError(null);
              try {
                const result = await issuePaymentReceipt(paymentId);
                setDocId(result.id);
                window.open(`/payments/documents/${result.id}/print`, "_blank", "noopener,noreferrer");
              } catch (err) {
                setError(err instanceof Error ? err.message : "Failed");
              }
            })
          }
        >
          {pending ? "Issuing…" : "Generate receipt"}
        </Button>
      ) : null}
      {error ? <p className="max-w-[14rem] text-right text-[11px] text-[var(--error)]">{error}</p> : null}
    </div>
  );
}

export function TaxInvoiceButton({
  leadId,
  canIssue,
}: {
  leadId: string;
  canIssue: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [docId, setDocId] = useState<string | null>(null);
  const [docNumber, setDocNumber] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    listPaymentDocumentsForLead(leadId)
      .then((rows) => {
        const inv = rows.find((r) => r.doc_kind === "tax_invoice");
        if (!cancelled && inv) {
          setDocId(inv.id);
          setDocNumber(inv.doc_number);
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [leadId]);

  if (!canIssue && !docId) return null;

  return (
    <div className="rounded-xl border border-[var(--border)] bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-[var(--text-dark)]">Tax invoice</p>
          <p className="text-xs text-[var(--text-muted)]">
            Generated printable invoice for this customer
            {docNumber ? ` · ${docNumber}` : ""}
          </p>
        </div>
        {docId ? (
          <a
            href={`/payments/documents/${docId}/print`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-9 items-center rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm font-semibold text-[var(--text-body)] hover:bg-[var(--bg)]"
          >
            Open invoice
          </a>
        ) : (
          <Button
            type="button"
            size="sm"
            disabled={pending || !canIssue}
            onClick={() =>
              startTransition(async () => {
                setError(null);
                try {
                  const result = await issueTaxInvoice(leadId);
                  setDocId(result.id);
                  setDocNumber(result.docNumber);
                  window.open(
                    `/payments/documents/${result.id}/print`,
                    "_blank",
                    "noopener,noreferrer"
                  );
                } catch (err) {
                  setError(err instanceof Error ? err.message : "Failed");
                }
              })
            }
          >
            {pending ? "Issuing…" : "Generate invoice"}
          </Button>
        )}
      </div>
      {error ? <p className="mt-2 text-sm text-[var(--error)]">{error}</p> : null}
    </div>
  );
}
