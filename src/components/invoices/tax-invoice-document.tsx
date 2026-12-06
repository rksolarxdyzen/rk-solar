import type { InvoiceCompanySettings, SalesInvoiceLineRow, SalesInvoiceRow } from "@/actions/invoices";

export const TAX_INVOICE_CSS = `
@media print {
  .ti-toolbar { display: none !important; }
  .ti-doc { margin: 0 !important; background: #fff !important; padding: 0 !important; }
  .ti-page { box-shadow: none !important; margin: 0 !important; width: auto !important; min-height: 0 !important; }
  @page { size: A4; margin: 12mm 14mm; }
  body:has(.ti-doc) [data-brand-watermark] { display: none !important; }
}
body:has(.ti-doc) [data-brand-watermark] { display: none !important; }
.ti-doc { max-width: 210mm; margin: 24px auto 48px; background: #e8e8e8; padding: 16px 0 32px; color: #111; font-family: "Segoe UI", system-ui, sans-serif; }
.ti-page { background: #fff; width: 210mm; min-height: 297mm; margin: 0 auto; padding: 16mm 14mm; box-sizing: border-box; box-shadow: 0 1px 6px rgba(0,0,0,.12); font-size: 12px; line-height: 1.4; }
.ti-head { display: flex; justify-content: space-between; gap: 16px; border-bottom: 2px solid #1E3A5F; padding-bottom: 12px; margin-bottom: 14px; }
.ti-title { margin: 0; font-size: 20px; color: #1E3A5F; letter-spacing: .04em; }
.ti-meta { text-align: right; }
.ti-meta strong { color: #E85A20; }
.ti-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 14px; }
.ti-box { border: 1px solid #d0d7e2; border-radius: 8px; padding: 10px 12px; }
.ti-box h3 { margin: 0 0 6px; font-size: 11px; text-transform: uppercase; letter-spacing: .06em; color: #64748b; }
.ti-box p { margin: 0 0 3px; }
.ti-table { width: 100%; border-collapse: collapse; margin: 8px 0 12px; }
.ti-table th, .ti-table td { border: 1px solid #d0d7e2; padding: 6px 8px; vertical-align: top; }
.ti-table th { background: #f1f5f9; font-size: 11px; text-align: left; }
.ti-num { text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; }
.ti-totals { margin-left: auto; width: min(280px, 100%); }
.ti-totals table { width: 100%; border-collapse: collapse; }
.ti-totals td { padding: 4px 0; }
.ti-totals .ti-grand td { border-top: 2px solid #1E3A5F; font-weight: 700; padding-top: 8px; }
.ti-words { margin-top: 12px; font-style: italic; }
.ti-stamp { margin-top: 20px; text-align: right; }
.ti-stamp img { width: 200px; height: auto; max-height: 110px; object-fit: contain; }
.ti-void { color: #b91c1c; font-weight: 700; letter-spacing: .08em; }
.ti-draft { color: #b45309; font-weight: 600; }
`;

function money(n: number) {
  return `₹${Number(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function TaxInvoiceDocument({
  invoice,
  lines,
  settings,
}: {
  invoice: SalesInvoiceRow;
  lines: SalesInvoiceLineRow[];
  settings: InvoiceCompanySettings;
}) {
  const titleNo = invoice.invoice_no || "DRAFT";
  return (
    <div className="ti-doc">
      <section className="ti-page">
        <div className="ti-head">
          <div>
            <h1 className="ti-title">TAX INVOICE</h1>
            <p style={{ margin: "4px 0 0", fontWeight: 700 }}>{settings.seller_name}</p>
            {settings.seller_address ? <p style={{ margin: 0, whiteSpace: "pre-wrap" }}>{settings.seller_address}</p> : null}
            {settings.seller_gstin ? <p style={{ margin: "4px 0 0" }}>GSTIN: {settings.seller_gstin}</p> : null}
            {(settings.seller_phone || settings.seller_email) && (
              <p style={{ margin: "2px 0 0" }}>
                {[settings.seller_phone, settings.seller_email].filter(Boolean).join(" · ")}
              </p>
            )}
          </div>
          <div className="ti-meta">
            <p>
              Invoice No: <strong>{titleNo}</strong>
            </p>
            <p>Date: {invoice.invoice_date}</p>
            {invoice.status === "void" ? <p className="ti-void">VOID</p> : null}
            {invoice.status === "draft" ? <p className="ti-draft">DRAFT</p> : null}
          </div>
        </div>

        <div className="ti-grid">
          <div className="ti-box">
            <h3>Bill To</h3>
            <p>
              <strong>{invoice.buyer_name}</strong>
            </p>
            {invoice.buyer_address ? <p style={{ whiteSpace: "pre-wrap" }}>{invoice.buyer_address}</p> : null}
            {invoice.buyer_phone ? <p>Phone: {invoice.buyer_phone}</p> : null}
            {invoice.buyer_gstin ? <p>GSTIN: {invoice.buyer_gstin}</p> : null}
            {invoice.buyer_state ? <p>State: {invoice.buyer_state}</p> : null}
          </div>
          <div className="ti-box">
            <h3>Bank details</h3>
            {settings.bank_name || settings.bank_account_number ? (
              <>
                {settings.bank_account_name ? <p>{settings.bank_account_name}</p> : null}
                {settings.bank_name ? <p>{settings.bank_name}</p> : null}
                {settings.bank_account_number ? <p>A/c: {settings.bank_account_number}</p> : null}
                {settings.bank_ifsc ? <p>IFSC: {settings.bank_ifsc}</p> : null}
                {settings.bank_branch ? <p>Branch: {settings.bank_branch}</p> : null}
              </>
            ) : (
              <p>Not configured in invoice settings.</p>
            )}
          </div>
        </div>

        <table className="ti-table">
          <thead>
            <tr>
              <th style={{ width: "36px" }}>#</th>
              <th>Description</th>
              <th>HSN</th>
              <th className="ti-num">Qty</th>
              <th className="ti-num">Rate</th>
              <th className="ti-num">Taxable</th>
              <th className="ti-num">GST%</th>
              <th className="ti-num">Total</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((line, i) => (
              <tr key={line.id}>
                <td>{i + 1}</td>
                <td>{line.description}</td>
                <td>{line.hsn_sac || "—"}</td>
                <td className="ti-num">
                  {line.qty} {line.unit || ""}
                </td>
                <td className="ti-num">{money(line.rate)}</td>
                <td className="ti-num">{money(line.taxable_amount)}</td>
                <td className="ti-num">{Number(line.gst_rate)}%</td>
                <td className="ti-num">{money(line.line_total)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="ti-totals">
          <table>
            <tbody>
              <tr>
                <td>Taxable</td>
                <td className="ti-num">{money(invoice.taxable_total)}</td>
              </tr>
              <tr>
                <td>CGST</td>
                <td className="ti-num">{money(invoice.cgst_total)}</td>
              </tr>
              <tr>
                <td>SGST</td>
                <td className="ti-num">{money(invoice.sgst_total)}</td>
              </tr>
              {Number(invoice.igst_total) > 0 ? (
                <tr>
                  <td>IGST</td>
                  <td className="ti-num">{money(invoice.igst_total)}</td>
                </tr>
              ) : null}
              <tr className="ti-grand">
                <td>Grand total</td>
                <td className="ti-num">{money(invoice.grand_total)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        {invoice.amount_in_words ? (
          <p className="ti-words">Amount in words: {invoice.amount_in_words}</p>
        ) : null}
        {invoice.notes ? <p style={{ marginTop: 10 }}>Notes: {invoice.notes}</p> : null}

        {invoice.show_stamp ? (
          <div className="ti-stamp">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/stamp.svg" alt="Company stamp" />
          </div>
        ) : null}
      </section>
    </div>
  );
}
