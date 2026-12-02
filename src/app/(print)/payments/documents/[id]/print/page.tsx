import { notFound } from "next/navigation";
import { getPaymentDocument } from "@/actions/payment-documents";
import { PrintToolbar } from "@/components/quotations/print-toolbar";
import {
  PAYMENT_DOC_CSS,
  PaymentDocDocument,
} from "@/components/payments/payment-doc-document";
import type { PaymentDocPayload } from "@/lib/payments/payment-documents";

export const dynamic = "force-dynamic";

export default async function PaymentDocumentPrintPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  let doc: Awaited<ReturnType<typeof getPaymentDocument>>;
  try {
    doc = await getPaymentDocument(id);
  } catch {
    notFound();
  }

  const payload = (doc.payload ?? {}) as PaymentDocPayload;

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: PAYMENT_DOC_CSS }} />
      <PrintToolbar
        quotationNo={doc.doc_number}
        backHref={`/leads/${doc.lead_id}`}
      />
      <PaymentDocDocument
        kind={doc.doc_kind}
        docNumber={doc.doc_number}
        issuedAt={doc.issued_at}
        payload={payload}
      />
    </>
  );
}
