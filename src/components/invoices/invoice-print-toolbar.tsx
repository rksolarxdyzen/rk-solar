"use client";

import { useRouter } from "next/navigation";

export function InvoicePrintToolbar({
  title,
  backHref,
}: {
  title: string;
  backHref: string;
}) {
  const router = useRouter();

  return (
    <div className="ti-toolbar qp-toolbar">
      <p>
        Tax invoice · <strong>{title}</strong> · Print → Save as PDF (scale 100%, margins none).
      </p>
      <div className="qp-toolbar-actions">
        <button
          type="button"
          className="qp-btn-ghost"
          onClick={() => {
            if (window.history.length > 1) router.back();
            else router.push(backHref);
          }}
        >
          Back
        </button>
        <button type="button" className="qp-btn-print" onClick={() => window.print()}>
          Print / Save PDF
        </button>
      </div>
    </div>
  );
}
