import {
  MODEL_AGREEMENT_DISCLAIMER,
  MODEL_AGREEMENT_EXECUTION_LEAD,
  MODEL_AGREEMENT_FIRST_PARTY_CLAUSES,
  MODEL_AGREEMENT_FIRST_PARTY_INTRO,
  MODEL_AGREEMENT_FIRST_PARTY_REF,
  MODEL_AGREEMENT_SECOND_PARTY_CLAUSES,
  MODEL_AGREEMENT_SECOND_PARTY_INTRO,
  MODEL_AGREEMENT_SECOND_PARTY_REF,
  MODEL_AGREEMENT_SUBTITLE,
  MODEL_AGREEMENT_TITLE,
  MODEL_AGREEMENT_WHEREAS,
} from "@/lib/agreements/model-agreement-content";
import {
  MODEL_AGREEMENT_STAMP_SRC,
  blankOr,
  type ModelAgreementFields,
} from "@/lib/agreements/model-agreement";

/** Second-party clauses on page 2 (1–8), remainder + signatures on page 3. */
const SECOND_PARTY_PAGE_SPLIT = 8;

export const MODEL_AGREEMENT_CSS = `
/* Hide CRM logo watermark on agreement screens (stamp is the seal). */
body:has(.ma-doc) [data-brand-watermark] { display: none !important; }
@media print {
  .ma-toolbar { display: none !important; }
  .ma-doc { margin: 0 !important; box-shadow: none !important; background: #fff !important; padding: 0 !important; }
  .ma-page { break-after: page; page-break-after: always; box-shadow: none !important; margin: 0 !important; width: auto !important; min-height: 0 !important; padding: 0 !important; }
  .ma-page:last-child { break-after: auto; page-break-after: auto; }
  @page { size: A4; margin: 14mm 16mm; }
}
.ma-doc {
  max-width: 210mm;
  margin: 24px auto 48px;
  font-family: "Times New Roman", Times, "Noto Serif", serif;
  color: #111;
  background: #e8e8e8;
  padding: 16px 0 32px;
}
.ma-page {
  background: #fff;
  width: 210mm;
  min-height: 297mm;
  margin: 0 auto 16px;
  padding: 18mm 16mm;
  box-sizing: border-box;
  box-shadow: 0 1px 6px rgba(0,0,0,.12);
  font-size: 12.5px;
  line-height: 1.45;
}
.ma-title {
  text-align: center;
  font-size: 15px;
  font-weight: 700;
  margin: 0 0 6px;
}
.ma-subtitle {
  text-align: center;
  font-size: 13px;
  font-weight: 700;
  margin: 0 0 16px;
  line-height: 1.35;
}
.ma-p { margin: 0 0 10px; text-align: justify; }
.ma-label { font-weight: 700; }
.ma-consumer {
  margin: 14px 0 0;
  padding: 10px 12px;
  border: 1px solid #333;
}
.ma-consumer p { margin: 0 0 4px; }
.ma-consumer p:last-child { margin-bottom: 0; }
.ma-section-title {
  font-weight: 700;
  margin: 14px 0 8px;
}
.ma-ol {
  margin: 0 0 12px;
  padding-left: 22px;
}
.ma-ol li { margin-bottom: 8px; text-align: justify; }
.ma-ol li .ma-clause-title { font-weight: 700; }
.ma-disclaimer {
  margin: 16px 0;
  font-style: italic;
  text-align: justify;
}
.ma-sign-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 24px;
  margin-top: 20px;
  align-items: start;
}
.ma-sign-col { min-width: 0; }
.ma-sign-col h3 {
  margin: 0 0 10px;
  font-size: 13px;
  font-weight: 700;
}
.ma-sign-line { margin: 8px 0; }
.ma-sign-blank {
  display: inline-block;
  min-width: 160px;
  border-bottom: 1px solid #111;
  height: 1.1em;
  vertical-align: baseline;
}
.ma-stamp-wrap {
  margin: 10px 0 4px;
  display: flex;
  justify-content: flex-start;
}
.ma-stamp {
  display: block;
  width: 220px;
  height: auto;
  max-width: 100%;
  max-height: 130px;
  object-fit: contain;
  object-position: left center;
}
.ma-muted { color: #444; }
.ma-schedule {
  width: 100%;
  border-collapse: collapse;
  margin-top: 12px;
}
.ma-schedule th,
.ma-schedule td {
  border: 1px solid #333;
  padding: 7px 10px;
  text-align: left;
  vertical-align: top;
}
.ma-schedule th {
  width: 38%;
  font-weight: 700;
  background: #f4f4f4;
}
`;

function FieldLine({ label, value }: { label: string; value: string }) {
  return (
    <p>
      <span className="ma-label">{label}:</span> {blankOr(value)}
    </p>
  );
}

export function ModelAgreementDocument({ fields }: { fields: ModelAgreementFields }) {
  const execution = MODEL_AGREEMENT_EXECUTION_LEAD.replace("{date}", fields.agreementDate);
  const pageA = MODEL_AGREEMENT_SECOND_PARTY_CLAUSES.slice(0, SECOND_PARTY_PAGE_SPLIT);
  const pageB = MODEL_AGREEMENT_SECOND_PARTY_CLAUSES.slice(SECOND_PARTY_PAGE_SPLIT);
  const vendorOffice = fields.vendor.registeredOffice.trim();

  return (
    <div className="ma-doc">
      <section className="ma-page">
        <h1 className="ma-title">{MODEL_AGREEMENT_TITLE}</h1>
        <p className="ma-subtitle">{MODEL_AGREEMENT_SUBTITLE}</p>
        <p className="ma-p">{execution}</p>
        <p className="ma-p ma-label">Between</p>
        <p className="ma-p">{MODEL_AGREEMENT_FIRST_PARTY_REF}</p>
        <p className="ma-p ma-label">And</p>
        <p className="ma-p">
          <span className="ma-label">Second Party (Vendor):</span> {fields.vendor.name}
        </p>
        <p className="ma-p">
          <span className="ma-label">Registered Office:</span> {blankOr(vendorOffice)}
        </p>
        {fields.vendor.phone ? (
          <p className="ma-p">
            <span className="ma-label">Phone:</span> {fields.vendor.phone}
          </p>
        ) : null}
        <p className="ma-p">{MODEL_AGREEMENT_SECOND_PARTY_REF}</p>
        <p className="ma-p ma-label">Whereas</p>
        <p className="ma-p">{MODEL_AGREEMENT_WHEREAS[0]}</p>
        <p className="ma-p ma-label">And whereas</p>
        <p className="ma-p">{MODEL_AGREEMENT_WHEREAS[1]}</p>
        <div className="ma-consumer">
          <p>
            <span className="ma-label">Date:</span> {fields.agreementDate}
          </p>
          <FieldLine label="First Party (Consumer)" value={fields.consumerName} />
          <FieldLine label="Consumer number" value={fields.consumerNumber} />
          <FieldLine label="Phone" value={fields.consumerPhone} />
          <FieldLine label="Address" value={fields.consumerAddress} />
          <FieldLine label="Complete address" value={fields.completeAddress} />
          <FieldLine label="District" value={fields.district} />
          <p>
            <span className="ma-label">State:</span> {fields.state}
          </p>
        </div>
      </section>

      <section className="ma-page">
        <p className="ma-section-title">{MODEL_AGREEMENT_FIRST_PARTY_INTRO}</p>
        <ol className="ma-ol">
          {MODEL_AGREEMENT_FIRST_PARTY_CLAUSES.map((text, i) => (
            <li key={i}>{text}</li>
          ))}
        </ol>
        <p className="ma-section-title">{MODEL_AGREEMENT_SECOND_PARTY_INTRO}</p>
        <ol className="ma-ol">
          {pageA.map((clause, i) => (
            <li key={i}>
              <span className="ma-clause-title">{clause.title}:</span> {clause.body}
            </li>
          ))}
        </ol>
      </section>

      <section className="ma-page">
        <ol className="ma-ol" start={SECOND_PARTY_PAGE_SPLIT + 1}>
          {pageB.map((clause, i) => (
            <li key={i}>
              <span className="ma-clause-title">{clause.title}:</span> {clause.body}
            </li>
          ))}
        </ol>

        <p className="ma-disclaimer">{MODEL_AGREEMENT_DISCLAIMER}</p>

        <div className="ma-sign-grid">
          <div className="ma-sign-col">
            <h3>First Party</h3>
            <p className="ma-sign-line">
              Sign: <span className="ma-sign-blank" />
            </p>
            <p className="ma-sign-line">
              <span className="ma-label">Name:</span> {blankOr(fields.consumerName)}
            </p>
            <p className="ma-sign-line ma-muted">{blankOr(fields.completeAddress)}</p>
            <p className="ma-sign-line">
              <span className="ma-label">Consumer number:</span> {blankOr(fields.consumerNumber)}
            </p>
            {fields.district ? (
              <p className="ma-sign-line">
                <span className="ma-label">District:</span> {fields.district},
              </p>
            ) : (
              <p className="ma-sign-line">
                <span className="ma-label">District:</span> {blankOr("")},
              </p>
            )}
            <p className="ma-sign-line">
              <span className="ma-label">State:</span> {fields.state},
            </p>
            <p className="ma-sign-line">
              <span className="ma-label">PIN Code:</span> {blankOr(fields.pinCode)}
            </p>
            <p className="ma-sign-line">
              <span className="ma-label">Date:</span> {fields.agreementDate}
            </p>
          </div>

          <div className="ma-sign-col">
            <h3>Second Party</h3>
            <p className="ma-sign-line">
              <span className="ma-label">Name:</span> {fields.vendor.name}
            </p>
            <p className="ma-sign-line">
              <span className="ma-label">Address:</span>
            </p>
            <p className="ma-sign-line ma-muted">{blankOr(vendorOffice)}</p>
            {fields.vendor.phone ? (
              <p className="ma-sign-line ma-muted">{fields.vendor.phone}</p>
            ) : null}
            <div className="ma-stamp-wrap">
              {/* eslint-disable-next-line @next/next/no-img-element -- print asset */}
              <img
                className="ma-stamp"
                src={MODEL_AGREEMENT_STAMP_SRC}
                alt="RK Bhabhor stamp"
              />
            </div>
            <p className="ma-sign-line">
              <span className="ma-label">Date:</span> {fields.agreementDate}
            </p>
          </div>
        </div>
      </section>

      <section className="ma-page">
        <h2 className="ma-title">Schedule of system particulars</h2>
        <p className="ma-p">
          Particulars of the rooftop solar system proposed for the First Party. These
          details form part of this agreement.
        </p>
        <table className="ma-schedule">
          <tbody>
            <tr>
              <th>Consumer name</th>
              <td>{blankOr(fields.consumerName)}</td>
            </tr>
            <tr>
              <th>Consumer number</th>
              <td>{blankOr(fields.consumerNumber)}</td>
            </tr>
            <tr>
              <th>Complete address</th>
              <td>{blankOr(fields.completeAddress)}</td>
            </tr>
            <tr>
              <th>Phone</th>
              <td>{blankOr(fields.consumerPhone)}</td>
            </tr>
            <tr>
              <th>System capacity</th>
              <td>{blankOr(fields.capacityKw)}</td>
            </tr>
            <tr>
              <th>Type of solar panel</th>
              <td>{blankOr(fields.panelType)}</td>
            </tr>
            <tr>
              <th>Module size</th>
              <td>{blankOr(fields.moduleSize)}</td>
            </tr>
            <tr>
              <th>Number of modules</th>
              <td>{blankOr(fields.panelCount)}</td>
            </tr>
            <tr>
              <th>Inverter details</th>
              <td>{blankOr(fields.inverterDetails)}</td>
            </tr>
            <tr>
              <th>Quotation no.</th>
              <td>{blankOr(fields.quotationNo)}</td>
            </tr>
            {fields.meterType ? (
              <tr>
                <th>Meter type</th>
                <td>{fields.meterType}</td>
              </tr>
            ) : null}
            {fields.paymentPlan ? (
              <tr>
                <th>Payment plan</th>
                <td>{fields.paymentPlan}</td>
              </tr>
            ) : null}
            <tr>
              <th>Date</th>
              <td>{fields.agreementDate}</td>
            </tr>
          </tbody>
        </table>
      </section>
    </div>
  );
}
