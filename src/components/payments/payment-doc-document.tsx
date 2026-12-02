import { BRAND } from "@/lib/brand";
import {
  companyPrintBlock,
  paymentDocTitle,
  type PaymentDocKind,
  type PaymentDocPayload,
} from "@/lib/payments/payment-documents";
import { formatCurrency, formatDate } from "@/lib/utils";

export const PAYMENT_DOC_CSS = `
.pd-page { font-family: "Segoe UI", system-ui, sans-serif; color: #1e293b; max-width: 720px; margin: 0 auto; padding: 32px 28px; }
.pd-head { display: flex; justify-content: space-between; gap: 16px; border-bottom: 3px solid #3158a6; padding-bottom: 16px; margin-bottom: 20px; }
.pd-brand { font-size: 22px; font-weight: 800; color: #3158a6; }
.pd-tag { font-size: 12px; color: #64748b; margin-top: 4px; }
.pd-meta { text-align: right; font-size: 13px; }
.pd-meta strong { display: block; font-size: 16px; color: #0f172a; }
.pd-title { font-size: 20px; font-weight: 700; margin: 8px 0 18px; }
.pd-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px 20px; font-size: 13px; margin-bottom: 18px; }
.pd-label { color: #64748b; font-size: 11px; text-transform: uppercase; letter-spacing: .04em; }
.pd-value { font-weight: 600; margin-top: 2px; }
.pd-table { width: 100%; border-collapse: collapse; font-size: 13px; margin-top: 8px; }
.pd-table th, .pd-table td { border: 1px solid #e2e8f0; padding: 10px 12px; text-align: left; }
.pd-table th { background: #f8fafc; font-size: 11px; text-transform: uppercase; letter-spacing: .04em; color: #64748b; }
.pd-table .amt { text-align: right; font-variant-numeric: tabular-nums; }
.pd-note { margin-top: 16px; font-size: 12px; color: #64748b; }
.pd-foot { margin-top: 28px; padding-top: 12px; border-top: 1px solid #e2e8f0; font-size: 11px; color: #94a3b8; }
@media print {
  .pd-page { padding: 0; max-width: none; }
}
`;

export function PaymentDocDocument({
  kind,
  docNumber,
  issuedAt,
  payload,
}: {
  kind: PaymentDocKind;
  docNumber: string;
  issuedAt: string;
  payload: PaymentDocPayload;
}) {
  const company = companyPrintBlock();
  const amount = Number(payload.amount) || 0;

  return (
    <div className="pd-page">
      <header className="pd-head">
        <div>
          <div className="pd-brand">{company.name}</div>
          <div className="pd-tag">{company.tagline}</div>
        </div>
        <div className="pd-meta">
          <strong>{paymentDocTitle(kind)}</strong>
          <div>{docNumber}</div>
          <div>Issued {formatDate(issuedAt)}</div>
        </div>
      </header>

      <h1 className="pd-title">{paymentDocTitle(kind)}</h1>

      <div className="pd-grid">
        <div>
          <div className="pd-label">Customer</div>
          <div className="pd-value">{payload.customerName}</div>
        </div>
        <div>
          <div className="pd-label">Phone</div>
          <div className="pd-value">{payload.customerPhone || "—"}</div>
        </div>
        {payload.customerAddress ? (
          <div>
            <div className="pd-label">Address</div>
            <div className="pd-value">{payload.customerAddress}</div>
          </div>
        ) : null}
        {payload.consumerNumber ? (
          <div>
            <div className="pd-label">Consumer number</div>
            <div className="pd-value">{payload.consumerNumber}</div>
          </div>
        ) : null}
        {payload.systemSizeKw ? (
          <div>
            <div className="pd-label">System size</div>
            <div className="pd-value">{payload.systemSizeKw} kW</div>
          </div>
        ) : null}
        {payload.panelName || payload.inverterCompany ? (
          <div>
            <div className="pd-label">System</div>
            <div className="pd-value">
              {[payload.panelName, payload.inverterCompany].filter(Boolean).join(" · ")}
            </div>
          </div>
        ) : null}
      </div>

      <table className="pd-table">
        <thead>
          <tr>
            <th>Description</th>
            <th className="amt">Amount (INR)</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              {kind === "receipt"
                ? `${payload.milestoneLabel || "Payment"} received`
                : "Solar project / package (snapshot)"}
              {kind === "receipt" && payload.transactionId
                ? ` · Txn ${payload.transactionId}`
                : ""}
              {kind === "receipt" && payload.method ? ` · ${payload.method}` : ""}
            </td>
            <td className="amt">{formatCurrency(amount)}</td>
          </tr>
          <tr>
            <td>
              <strong>Total</strong>
            </td>
            <td className="amt">
              <strong>{formatCurrency(amount)}</strong>
            </td>
          </tr>
        </tbody>
      </table>

      {payload.paidAt || payload.bankReference ? (
        <p className="pd-note">
          {payload.paidAt ? `Paid on ${formatDate(payload.paidAt)}. ` : ""}
          {payload.bankReference ? `Bank ref: ${payload.bankReference}.` : ""}
        </p>
      ) : null}

      {payload.note ? <p className="pd-note">{payload.note}</p> : null}

      {kind === "tax_invoice" ? (
        <p className="pd-note">
          GST breakup not stored on this file — GST as applicable / as per quotation.
        </p>
      ) : null}

      <footer className="pd-foot">
        Generated by {BRAND.name}. This is a computer-generated document.
      </footer>
    </div>
  );
}
