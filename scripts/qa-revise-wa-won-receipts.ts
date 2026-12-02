/**
 * Offline unit checks for reviseplan-wa-won-receipts (no DB).
 * Run: npx tsx scripts/qa-revise-wa-won-receipts.ts
 */
import { buildWhatsAppHref, whatsappDigits } from "../src/lib/domain/portal";
import { formatPaymentDocNumber } from "../src/lib/payments/payment-documents";

function assert(cond: unknown, msg: string) {
  if (!cond) throw new Error(msg);
}

const digits = whatsappDigits("9876543210");
assert(digits === "919876543210", `whatsappDigits got ${digits}`);
const href = buildWhatsAppHref("9876543210");
assert(href === "https://wa.me/919876543210", `wa href got ${href}`);
assert(!buildWhatsAppHref("9876543210").includes("?text="), "must not prefills text");

assert(
  formatPaymentDocNumber("receipt", 2026, 1) === "RKS-RCPT-2026-0001",
  "receipt number"
);
assert(
  formatPaymentDocNumber("tax_invoice", 2026, 12) === "RKS-INV-2026-0012",
  "invoice number"
);

console.log(
  JSON.stringify(
    {
      result: "PASSED",
      whatsapp: href,
      receiptNo: formatPaymentDocNumber("receipt", 2026, 1),
      invoiceNo: formatPaymentDocNumber("tax_invoice", 2026, 12),
    },
    null,
    2
  )
);
