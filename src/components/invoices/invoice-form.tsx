"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import {
  issueSalesInvoice,
  saveSalesInvoiceDraft,
  searchInvoiceLeads,
  type SalesInvoiceLineRow,
  type SalesInvoiceRow,
} from "@/actions/invoices";
import { computeInvoiceLine, computeInvoiceTotals, GST_RATE_OPTIONS } from "@/lib/invoices/gst";
import { amountInWordsInr } from "@/lib/invoices/amount-in-words";

type LineDraft = {
  key: string;
  description: string;
  hsn_sac: string;
  qty: string;
  unit: string;
  rate: string;
  gst_rate: string;
};

function emptyLine(): LineDraft {
  return {
    key: crypto.randomUUID(),
    description: "",
    hsn_sac: "",
    qty: "1",
    unit: "Nos",
    rate: "",
    gst_rate: "18",
  };
}

function linesFromRows(rows: SalesInvoiceLineRow[]): LineDraft[] {
  if (!rows.length) return [emptyLine()];
  return rows.map((r) => ({
    key: r.id,
    description: r.description,
    hsn_sac: r.hsn_sac ?? "",
    qty: String(r.qty),
    unit: r.unit ?? "Nos",
    rate: String(r.rate),
    gst_rate: String(r.gst_rate),
  }));
}

export function InvoiceForm({
  invoice,
  lines: initialLines,
  peekNumber,
}: {
  invoice?: SalesInvoiceRow | null;
  lines?: SalesInvoiceLineRow[];
  peekNumber?: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [buyerName, setBuyerName] = useState(invoice?.buyer_name ?? "");
  const [buyerAddress, setBuyerAddress] = useState(invoice?.buyer_address ?? "");
  const [buyerPhone, setBuyerPhone] = useState(invoice?.buyer_phone ?? "");
  const [buyerGstin, setBuyerGstin] = useState(invoice?.buyer_gstin ?? "");
  const [buyerState, setBuyerState] = useState(invoice?.buyer_state ?? "Gujarat");
  const [invoiceDate, setInvoiceDate] = useState(
    invoice?.invoice_date ?? new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" })
  );
  const [notes, setNotes] = useState(invoice?.notes ?? "");
  const [showStamp, setShowStamp] = useState(invoice?.show_stamp ?? true);
  const [leadId, setLeadId] = useState<string | null>(invoice?.lead_id ?? null);
  const [leadQuery, setLeadQuery] = useState("");
  const [leadHits, setLeadHits] = useState<
    Array<{ id: string; name: string; phone: string | null; address: string | null; city: string | null }>
  >([]);
  const [lines, setLines] = useState<LineDraft[]>(() => linesFromRows(initialLines ?? []));

  const computed = useMemo(() => {
    const rows = lines.map((l, i) =>
      computeInvoiceLine(
        {
          description: l.description || "Item",
          hsn_sac: l.hsn_sac,
          qty: Number(l.qty) || 0,
          unit: l.unit,
          rate: Number(l.rate) || 0,
          gst_rate: Number(l.gst_rate) || 0,
        },
        i
      )
    );
    return { rows, totals: computeInvoiceTotals(rows) };
  }, [lines]);

  function updateLine(key: string, patch: Partial<LineDraft>) {
    setLines((prev) => prev.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  }

  function searchLeads(value: string) {
    setLeadQuery(value);
    if (value.trim().length < 2) {
      setLeadHits([]);
      return;
    }
    void searchInvoiceLeads(value)
      .then(setLeadHits)
      .catch(() => setLeadHits([]));
  }

  function save(andIssue: boolean) {
    setError(null);
    startTransition(async () => {
      try {
        const { id } = await saveSalesInvoiceDraft({
          id: invoice?.id,
          invoice_date: invoiceDate,
          lead_id: leadId,
          buyer_name: buyerName,
          buyer_address: buyerAddress,
          buyer_phone: buyerPhone,
          buyer_gstin: buyerGstin,
          buyer_state: buyerState,
          notes,
          show_stamp: showStamp,
          lines: lines.map((l) => ({
            description: l.description,
            hsn_sac: l.hsn_sac,
            qty: Number(l.qty),
            unit: l.unit,
            rate: Number(l.rate),
            gst_rate: Number(l.gst_rate),
          })),
        });
        if (andIssue) {
          await issueSalesInvoice(id);
        }
        router.push(`/invoices/${id}`);
        router.refresh();
      } catch (e) {
        setError(e instanceof Error ? e.message : "Save failed");
      }
    });
  }

  const locked = invoice?.status === "issued" || invoice?.status === "void";

  return (
    <div className="space-y-6">
      {!locked && peekNumber ? (
        <p className="text-sm text-[var(--text-muted)]">
          Next number on issue: <span className="font-semibold text-[var(--text-dark)]">{peekNumber}</span>
        </p>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="inv-date">Invoice date</Label>
          <Input
            id="inv-date"
            type="date"
            value={invoiceDate}
            disabled={locked || pending}
            onChange={(e) => setInvoiceDate(e.target.value)}
          />
        </div>
        <div>
          <Label htmlFor="lead-q">Link lead (optional)</Label>
          <Input
            id="lead-q"
            value={leadQuery}
            disabled={locked || pending}
            placeholder="Search name or phone"
            onChange={(e) => searchLeads(e.target.value)}
          />
          {leadHits.length > 0 && !locked ? (
            <ul className="mt-1 max-h-40 overflow-auto rounded-lg border border-[var(--border)] bg-white text-sm">
              {leadHits.map((hit) => (
                <li key={hit.id}>
                  <button
                    type="button"
                    className="w-full px-3 py-2 text-left hover:bg-[var(--primary-light)]"
                    onClick={() => {
                      setLeadId(hit.id);
                      setBuyerName(hit.name);
                      setBuyerPhone(hit.phone ?? "");
                      setBuyerAddress([hit.address, hit.city].filter(Boolean).join(", "));
                      setLeadHits([]);
                      setLeadQuery(hit.name);
                    }}
                  >
                    {hit.name}
                    {hit.phone ? ` · ${hit.phone}` : ""}
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Label htmlFor="buyer-name">Buyer name</Label>
          <Input
            id="buyer-name"
            value={buyerName}
            disabled={locked || pending}
            onChange={(e) => setBuyerName(e.target.value)}
            required
          />
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="buyer-address">Buyer address</Label>
          <Textarea
            id="buyer-address"
            value={buyerAddress}
            disabled={locked || pending}
            onChange={(e) => setBuyerAddress(e.target.value)}
            rows={2}
          />
        </div>
        <div>
          <Label htmlFor="buyer-phone">Phone</Label>
          <Input
            id="buyer-phone"
            value={buyerPhone}
            disabled={locked || pending}
            onChange={(e) => setBuyerPhone(e.target.value)}
          />
        </div>
        <div>
          <Label htmlFor="buyer-gstin">Buyer GSTIN</Label>
          <Input
            id="buyer-gstin"
            value={buyerGstin}
            disabled={locked || pending}
            onChange={(e) => setBuyerGstin(e.target.value)}
          />
        </div>
        <div>
          <Label htmlFor="buyer-state">State</Label>
          <Input
            id="buyer-state"
            value={buyerState}
            disabled={locked || pending}
            onChange={(e) => setBuyerState(e.target.value)}
          />
        </div>
        <div className="flex items-end gap-2 pb-2">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={showStamp}
              disabled={locked || pending}
              onChange={(e) => setShowStamp(e.target.checked)}
            />
            Show company stamp on print
          </label>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-[var(--border)]">
        <table className="min-w-full text-sm">
          <thead className="bg-[var(--surface-muted)] text-left">
            <tr>
              <th className="px-3 py-2">Description</th>
              <th className="px-3 py-2">HSN</th>
              <th className="px-3 py-2">Qty</th>
              <th className="px-3 py-2">Rate</th>
              <th className="px-3 py-2">GST%</th>
              <th className="px-3 py-2">Line</th>
              <th className="px-3 py-2" />
            </tr>
          </thead>
          <tbody>
            {lines.map((line, idx) => {
              const c = computed.rows[idx];
              return (
                <tr key={line.key} className="border-t border-[var(--border)]">
                  <td className="px-2 py-2">
                    <Input
                      value={line.description}
                      disabled={locked || pending}
                      onChange={(e) => updateLine(line.key, { description: e.target.value })}
                    />
                  </td>
                  <td className="px-2 py-2 w-24">
                    <Input
                      value={line.hsn_sac}
                      disabled={locked || pending}
                      onChange={(e) => updateLine(line.key, { hsn_sac: e.target.value })}
                    />
                  </td>
                  <td className="px-2 py-2 w-20">
                    <Input
                      value={line.qty}
                      disabled={locked || pending}
                      onChange={(e) => updateLine(line.key, { qty: e.target.value })}
                    />
                  </td>
                  <td className="px-2 py-2 w-28">
                    <Input
                      value={line.rate}
                      disabled={locked || pending}
                      onChange={(e) => updateLine(line.key, { rate: e.target.value })}
                    />
                  </td>
                  <td className="px-2 py-2 w-24">
                    <select
                      className="h-10 w-full rounded-lg border border-[var(--border)] bg-white px-2"
                      value={line.gst_rate}
                      disabled={locked || pending}
                      onChange={(e) => updateLine(line.key, { gst_rate: e.target.value })}
                    >
                      {GST_RATE_OPTIONS.map((r) => (
                        <option key={r} value={r}>
                          {r}%
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-3 py-2 whitespace-nowrap tabular-nums">
                    ₹{c.line_total.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                  </td>
                  <td className="px-2 py-2">
                    {!locked && lines.length > 1 ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        disabled={pending}
                        onClick={() => setLines((prev) => prev.filter((l) => l.key !== line.key))}
                      >
                        Remove
                      </Button>
                    ) : null}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {!locked ? (
        <Button type="button" variant="secondary" size="sm" disabled={pending} onClick={() => setLines((p) => [...p, emptyLine()])}>
          Add line
        </Button>
      ) : null}

      <div className="rounded-xl border border-[var(--border)] bg-white p-4 text-sm">
        <div className="flex flex-wrap gap-x-6 gap-y-1">
          <span>Taxable: ₹{computed.totals.taxable_total.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span>
          <span>CGST: ₹{computed.totals.cgst_total.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span>
          <span>SGST: ₹{computed.totals.sgst_total.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span>
          <span className="font-semibold">
            Total: ₹{computed.totals.grand_total.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
          </span>
        </div>
        <p className="mt-2 text-[var(--text-muted)]">{amountInWordsInr(computed.totals.grand_total)}</p>
      </div>

      <div>
        <Label htmlFor="notes">Notes</Label>
        <Textarea
          id="notes"
          value={notes}
          disabled={locked || pending}
          onChange={(e) => setNotes(e.target.value)}
          rows={2}
        />
      </div>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      {!locked ? (
        <div className="flex flex-wrap gap-2">
          <Button type="button" disabled={pending} onClick={() => save(false)}>
            {pending ? "Saving…" : "Save draft"}
          </Button>
          <Button type="button" variant="secondary" disabled={pending} onClick={() => save(true)}>
            Save & issue
          </Button>
        </div>
      ) : null}
    </div>
  );
}
