"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import {
  saveInvoiceNumberingSettings,
  type InvoiceCompanySettings,
} from "@/actions/invoices";
import { NUMBERING_FORMAT_OPTIONS } from "@/lib/quotations/quotation-numbering";
import { allocateInvoiceNumberFromSettings } from "@/lib/invoices/numbering";

export function InvoiceNumberingSettingsForm({
  initial,
}: {
  initial: InvoiceCompanySettings;
}) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [prefix, setPrefix] = useState(initial.invoice_prefix);
  const [format, setFormat] = useState(initial.invoice_numbering_format);
  const [nextNumber, setNextNumber] = useState(String(initial.invoice_next_number));
  const [padding, setPadding] = useState(String(initial.invoice_number_padding));
  const [sellerName, setSellerName] = useState(initial.seller_name);
  const [sellerAddress, setSellerAddress] = useState(initial.seller_address);
  const [sellerGstin, setSellerGstin] = useState(initial.seller_gstin);
  const [sellerPhone, setSellerPhone] = useState(initial.seller_phone);
  const [sellerEmail, setSellerEmail] = useState(initial.seller_email);
  const [bankAccountName, setBankAccountName] = useState(initial.bank_account_name);
  const [bankName, setBankName] = useState(initial.bank_name);
  const [bankAccountNumber, setBankAccountNumber] = useState(initial.bank_account_number);
  const [bankIfsc, setBankIfsc] = useState(initial.bank_ifsc);
  const [bankBranch, setBankBranch] = useState(initial.bank_branch);

  const preview = allocateInvoiceNumberFromSettings({
    invoice_prefix: prefix,
    invoice_numbering_format: format,
    invoice_next_number: Number(nextNumber) || 1,
    invoice_number_padding: Number(padding) || 4,
    invoice_numbering_period: initial.invoice_numbering_period,
  }).invoiceNo;

  function save() {
    setMessage(null);
    setError(null);
    startTransition(async () => {
      try {
        await saveInvoiceNumberingSettings({
          prefix,
          format,
          nextNumber: Number(nextNumber),
          padding: Number(padding),
          seller_name: sellerName,
          seller_address: sellerAddress,
          seller_gstin: sellerGstin,
          seller_phone: sellerPhone,
          seller_email: sellerEmail,
          bank_account_name: bankAccountName,
          bank_name: bankName,
          bank_account_number: bankAccountNumber,
          bank_ifsc: bankIfsc,
          bank_branch: bankBranch,
        });
        setMessage("Saved.");
      } catch (e) {
        setError(e instanceof Error ? e.message : "Save failed");
      }
    });
  }

  return (
    <div className="space-y-6">
      <section className="space-y-3 rounded-xl border border-[var(--border)] bg-white p-4">
        <h2 className="font-semibold text-[var(--text-dark)]">Invoice numbering</h2>
        <p className="text-sm text-[var(--text-muted)]">
          Preview next number: <strong>{preview}</strong>
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <Label htmlFor="prefix">Prefix</Label>
            <Input id="prefix" value={prefix} onChange={(e) => setPrefix(e.target.value)} disabled={pending} />
          </div>
          <div>
            <Label htmlFor="format">Format</Label>
            <select
              id="format"
              className="h-10 w-full rounded-lg border border-[var(--border)] bg-white px-3"
              value={format}
              disabled={pending}
              onChange={(e) => setFormat(e.target.value as typeof format)}
            >
              {NUMBERING_FORMAT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label} — {opt.example.replace("QTN", prefix || "RKB")}
                </option>
              ))}
            </select>
          </div>
          <div>
            <Label htmlFor="next">Next number</Label>
            <Input
              id="next"
              type="number"
              min={1}
              value={nextNumber}
              onChange={(e) => setNextNumber(e.target.value)}
              disabled={pending}
            />
          </div>
          <div>
            <Label htmlFor="pad">Padding</Label>
            <Input
              id="pad"
              type="number"
              min={3}
              max={6}
              value={padding}
              onChange={(e) => setPadding(e.target.value)}
              disabled={pending}
            />
          </div>
        </div>
      </section>

      <section className="space-y-3 rounded-xl border border-[var(--border)] bg-white p-4">
        <h2 className="font-semibold text-[var(--text-dark)]">Seller on invoice</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Label htmlFor="sname">Name</Label>
            <Input id="sname" value={sellerName} onChange={(e) => setSellerName(e.target.value)} disabled={pending} />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="saddr">Address</Label>
            <Textarea
              id="saddr"
              rows={2}
              value={sellerAddress}
              onChange={(e) => setSellerAddress(e.target.value)}
              disabled={pending}
            />
          </div>
          <div>
            <Label htmlFor="sgstin">GSTIN</Label>
            <Input id="sgstin" value={sellerGstin} onChange={(e) => setSellerGstin(e.target.value)} disabled={pending} />
          </div>
          <div>
            <Label htmlFor="sphone">Phone</Label>
            <Input id="sphone" value={sellerPhone} onChange={(e) => setSellerPhone(e.target.value)} disabled={pending} />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="semail">Email</Label>
            <Input id="semail" value={sellerEmail} onChange={(e) => setSellerEmail(e.target.value)} disabled={pending} />
          </div>
        </div>
      </section>

      <section className="space-y-3 rounded-xl border border-[var(--border)] bg-white p-4">
        <h2 className="font-semibold text-[var(--text-dark)]">Bank details</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <Label htmlFor="bacc">Account name</Label>
            <Input id="bacc" value={bankAccountName} onChange={(e) => setBankAccountName(e.target.value)} disabled={pending} />
          </div>
          <div>
            <Label htmlFor="bname">Bank</Label>
            <Input id="bname" value={bankName} onChange={(e) => setBankName(e.target.value)} disabled={pending} />
          </div>
          <div>
            <Label htmlFor="bno">Account number</Label>
            <Input id="bno" value={bankAccountNumber} onChange={(e) => setBankAccountNumber(e.target.value)} disabled={pending} />
          </div>
          <div>
            <Label htmlFor="bifsc">IFSC</Label>
            <Input id="bifsc" value={bankIfsc} onChange={(e) => setBankIfsc(e.target.value)} disabled={pending} />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="bbr">Branch</Label>
            <Input id="bbr" value={bankBranch} onChange={(e) => setBankBranch(e.target.value)} disabled={pending} />
          </div>
        </div>
      </section>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      {message ? <p className="text-sm text-green-700">{message}</p> : null}
      <Button type="button" disabled={pending} onClick={save}>
        {pending ? "Saving…" : "Save settings"}
      </Button>
    </div>
  );
}
