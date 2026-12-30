"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export function ModelAgreementToolbar({
  title,
  backHref,
  autoPrint = false,
  missing = [],
}: {
  title: string;
  backHref: string;
  autoPrint?: boolean;
  missing?: string[];
}) {
  const router = useRouter();

  useEffect(() => {
    if (!autoPrint) return;
    let cancelled = false;
    let timer: number | undefined;
    const fontsReady = document.fonts?.ready ?? Promise.resolve();
    const fallback = new Promise<void>((resolve) => window.setTimeout(resolve, 3000));
    void Promise.race([fontsReady, fallback]).then(() => {
      if (cancelled) return;
      timer = window.setTimeout(() => window.print(), 150);
    });
    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
    };
  }, [autoPrint]);

  function handlePrint() {
    const fontsReady = document.fonts?.ready ?? Promise.resolve();
    void fontsReady.then(() => window.print());
  }

  function handleBack() {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
      return;
    }
    router.push(backHref);
  }

  return (
    <div className="ma-toolbar qp-toolbar">
      <div>
        <p>
          Model agreement · <strong>{title}</strong> · Use browser Print → Save as PDF
          (scale 100%, margins none).
        </p>
        {missing.length > 0 ? (
          <p className="ma-missing" role="status">
            Fill before printing if possible: {missing.join(", ")}. Missing lines print blank.
          </p>
        ) : null}
      </div>
      <div className="qp-toolbar-actions">
        <button type="button" className="qp-btn-ghost" onClick={handleBack}>
          Back
        </button>
        <button type="button" className="qp-btn-print" onClick={handlePrint}>
          Print / Save PDF
        </button>
      </div>
    </div>
  );
}
