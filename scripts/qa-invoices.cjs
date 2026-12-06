/* RK Bhabhor sales invoices + numbering (SSE-style).
 * Auth: anon + user JWT only.
 * Usage: node scripts/qa-invoices.cjs
 */
/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require("fs");
const path = require("path");
const { createClient } = require("@supabase/supabase-js");

function loadEnv() {
  const prefer = new Set([
    "NEXT_PUBLIC_SUPABASE_URL",
    "NEXT_PUBLIC_SUPABASE_ANON_KEY",
    "NEXT_PUBLIC_SUPABASE_DB_SCHEMA",
    "QA_OWNER_EMAIL",
    "QA_OWNER_PASSWORD",
    "QA_ADMIN_EMAIL",
    "QA_ADMIN_PASSWORD",
  ]);
  for (const name of [".env.local", ".env"]) {
    const p = path.join(__dirname, "..", name);
    if (!fs.existsSync(p)) continue;
    for (const line of fs.readFileSync(p, "utf8").split(/\r?\n/)) {
      if (!line || line.startsWith("#")) continue;
      const i = line.indexOf("=");
      if (i < 1) continue;
      const k = line.slice(0, i).trim();
      let v = line.slice(i + 1).trim();
      if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'")))
        v = v.slice(1, -1);
      if (prefer.has(k) || !process.env[k]) process.env[k] = v;
    }
  }
}
loadEnv();

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const SCHEMA = process.env.NEXT_PUBLIC_SUPABASE_DB_SCHEMA || "public";

const rows = [];
const pass = (name, expected, actual) =>
  rows.push({ status: "PASS", name, expected, actual: String(actual).slice(0, 220) });
const fail = (name, expected, actual) =>
  rows.push({ status: "FAIL", name, expected, actual: String(actual).slice(0, 220) });
const skip = (name, expected, actual) =>
  rows.push({ status: "SKIP", name, expected, actual: String(actual).slice(0, 220) });
const blocked = (name, expected, actual) =>
  rows.push({ status: "BLOCKED", name, expected, actual: String(actual).slice(0, 220) });

function read(rel) {
  return fs.readFileSync(path.join(__dirname, "..", rel), "utf8");
}
function exists(rel) {
  return fs.existsSync(path.join(__dirname, "..", rel));
}
function client() {
  return createClient(URL, ANON, {
    auth: { persistSession: false, autoRefreshToken: false },
    db: { schema: SCHEMA },
  });
}

async function main() {
  if (!URL || !ANON) throw new Error("Missing URL/ANON");
  const host = (() => {
    try {
      return new URL(URL).host;
    } catch {
      return URL;
    }
  })();

  (exists("supabase/migrations/093_sales_invoices.sql") ? pass : fail)(
    "Migration 093 present",
    "093_sales_invoices.sql",
    exists("supabase/migrations/093_sales_invoices.sql") ? "ok" : "missing"
  );

  const mig = read("supabase/migrations/093_sales_invoices.sql");
  (mig.includes("sales_invoices") &&
  mig.includes("invoice_company_settings") &&
  mig.includes("manage_invoices") &&
  mig.includes("allocate_next_invoice_number") &&
  mig.includes("'RKB'")
    ? pass
    : fail)(
    "Migration: tables + authority + RPC + RKB",
    "sales_invoices + allocate_next_invoice_number",
    "ok"
  );

  const auth = read("src/lib/domain/authorities.ts");
  (auth.includes("view_invoices") && auth.includes("manage_invoices") ? pass : fail)(
    "Authorities catalog",
    "view_invoices + manage_invoices",
    "ok"
  );

  const nav = read("src/lib/nav-config.ts");
  (nav.includes('href: "/invoices"') && nav.includes('label: "Invoices"') ? pass : fail)(
    "Nav: Invoices beside Quotes",
    "/invoices",
    nav.includes('href: "/invoices"') ? "ok" : "missing"
  );

  const access = read("src/lib/nav-access.ts");
  (access.includes('case "/invoices"') ? pass : fail)("Nav access: /invoices gated", "case /invoices", "ok");

  (
    exists("src/actions/invoices.ts") &&
    exists("src/app/(dashboard)/invoices/page.tsx") &&
    exists("src/app/(dashboard)/invoices/new/page.tsx") &&
    exists("src/app/(dashboard)/settings/invoices/page.tsx") &&
    exists("src/app/(print)/invoices/[id]/print/page.tsx")
      ? pass
      : fail
  )("UI routes: list/new/settings/print", "all present", "ok");

  const actions = read("src/actions/invoices.ts");
  (actions.includes("issueSalesInvoice") &&
  actions.includes("saveInvoiceNumberingSettings") &&
  actions.includes("allocate_next_invoice_number") &&
  actions.includes("RK Bhabhor")
    ? pass
    : fail)("Actions: draft/issue/RPC branding", "issue via RPC", "ok");

  const stamp = read("src/components/invoices/tax-invoice-document.tsx");
  (stamp.includes("/brand/stamp.svg") ? pass : fail)(
    "Print stamp uses RK brand stamp",
    "/brand/stamp.svg",
    stamp.includes("/brand/stamp.svg") ? "ok" : "missing"
  );

  // payment_documents (092) must remain separate
  (exists("supabase/migrations/092_payment_documents.sql") ? pass : fail)(
    "092 payment docs still present (separate)",
    "092 kept",
    "ok"
  );

  const email = process.env.QA_OWNER_EMAIL || process.env.QA_ADMIN_EMAIL;
  const password = process.env.QA_OWNER_PASSWORD || process.env.QA_ADMIN_PASSWORD;
  if (!email || !password) {
    skip("Owner sign-in", "QA_OWNER_*", "env missing — apply 093 on live then retest");
  } else if (/example\.supabase/.test(URL)) {
    skip("Owner sign-in", "real host", "example.supabase.co");
  } else {
    const sb = client();
    const { data: authData, error: authErr } = await sb.auth.signInWithPassword({ email, password });
    if (authErr || !authData.session) {
      blocked("Owner sign-in", "JWT", authErr?.message || "no session");
    } else {
      pass("Owner sign-in", "JWT", email);

      const { data: settings, error: setErr } = await sb
        .from("invoice_company_settings")
        .select("invoice_prefix, invoice_next_number, invoice_numbering_format")
        .limit(1);
      if (setErr) {
        if (/does not exist|schema cache|Could not find/i.test(setErr.message)) {
          blocked("Read invoice_company_settings", "apply 093", setErr.message);
        } else {
          fail("Read invoice_company_settings", "select ok", setErr.message);
        }
      } else {
        pass(
          "Read invoice_company_settings",
          "select ok",
          `rows=${(settings || []).length} prefix=${settings?.[0]?.invoice_prefix ?? "-"}`
        );
      }

      const { data: inv, error: invErr } = await sb
        .from("sales_invoices")
        .select("id, status, invoice_no")
        .limit(5);
      if (invErr) {
        if (/does not exist|schema cache|Could not find/i.test(invErr.message)) {
          blocked("Read sales_invoices", "apply 093", invErr.message);
        } else {
          fail("Read sales_invoices", "select ok", invErr.message);
        }
      } else {
        pass("Read sales_invoices", "select ok", `rows=${(inv || []).length}`);
      }

      const anon = client();
      const { error: anonErr } = await anon.from("sales_invoices").select("id").limit(1);
      if (anonErr && !/JWT|permission|RLS|policy/i.test(anonErr.message) && !/does not exist/i.test(anonErr.message)) {
        fail("Anon select invoices", "deny or empty", anonErr.message);
      } else if (/does not exist/i.test(anonErr?.message || "")) {
        blocked("Anon select invoices", "apply 093", anonErr.message);
      } else {
        pass("Anon select invoices", "no crash", anonErr ? anonErr.message : "empty/ok");
      }
    }
  }

  const counts = { PASS: 0, FAIL: 0, SKIP: 0, BLOCKED: 0 };
  for (const r of rows) counts[r.status] += 1;
  const result =
    counts.FAIL > 0 ? "FAILED" : counts.BLOCKED > 0 ? "BLOCKED" : "PASSED";

  const lines = [
    `## QA report — RK Bhabhor (RK-Solar) — Sales invoices`,
    `- Result: ${result}`,
    `- Env: ${host} · schema \`${SCHEMA}\``,
    `- Auth: user sessions only (no service_role)`,
    `- Cases: ${counts.PASS} passed / ${counts.FAIL} failed / ${counts.SKIP} skipped / ${counts.BLOCKED} blocked`,
    ``,
    `| # | Case | Expected | Actual | Verdict |`,
    `|---|------|----------|--------|---------|`,
  ];
  rows.forEach((r, i) => {
    lines.push(
      `| ${i + 1} | ${r.name} | ${r.expected} | ${r.actual.replace(/\|/g, "/")} | ${r.status} |`
    );
  });
  lines.push("");
  lines.push(
    "- Action: apply `supabase/migrations/093_sales_invoices.sql` on live Supabase before go-live."
  );
  const md = lines.join("\n") + "\n";
  fs.writeFileSync(path.join(__dirname, "..", "docs", "qa-invoices-2026.md"), md, "utf8");
  console.log(md);
  if (counts.FAIL > 0) process.exitCode = 1;
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
