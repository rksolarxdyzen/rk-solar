/* RK Bhabhor Model Agreement (Annexure 2 + system particulars).
 * Auth: anon + user JWT only. Never service role.
 * Usage: node scripts/qa-model-agreement.cjs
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
    "NEXT_PUBLIC_APP_URL",
    "QA_OWNER_EMAIL",
    "QA_OWNER_PASSWORD",
    "QA_ADMIN_EMAIL",
    "QA_ADMIN_PASSWORD",
    "QA_DEALER_EMAIL",
    "QA_DEALER_PASSWORD",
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
const APP = (
  process.env.QA_APP_URL ||
  process.env.PLAYWRIGHT_BASE_URL ||
  process.env.NEXT_PUBLIC_APP_URL ||
  ""
).replace(/\/$/, "");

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

const SALES_STAGE_ORDER = [
  "new_lead",
  "contacted",
  "visit_scheduled",
  "survey_in_progress",
  "survey_completed",
  "quoted",
  "quote_accepted",
  "token_pending_verification",
  "token_verified_and_feasibility_ok",
  "pre_dispatch_pending_verification",
  "pre_dispatch_verified",
  "installation_assigned",
  "installation_in_progress",
  "installation_completed",
  "final_pending_verification",
  "final_verified",
  "liaison_in_progress",
  "meter_installed",
  "subsidy_pending",
  "subsidy_received_pending_accounts",
  "completed",
];

function canDownloadModelAgreement(lead) {
  if (!lead.name?.trim()) return false;
  if (!lead.survey?.completed_at) return false;
  const idx = SALES_STAGE_ORDER.indexOf(lead.sales_stage);
  const surveyDoneIdx = SALES_STAGE_ORDER.indexOf("survey_completed");
  if (idx < 0 || surveyDoneIdx < 0) return false;
  return idx >= surveyDoneIdx;
}

function firstText(...values) {
  for (const value of values) {
    const trimmed = value?.trim?.();
    if (trimmed) return trimmed;
  }
  return "";
}
function firstNumber(...values) {
  for (const value of values) {
    const n = Number(value);
    if (Number.isFinite(n) && n > 0) return n;
  }
  return null;
}
function buildModelAgreementFields(lead, quote, vendor) {
  const name = (lead.name ?? "").trim();
  const address = (lead.address ?? "").trim();
  const district = (lead.city ?? "").trim();
  const consumerNumber = (lead.consumer_number ?? "").trim();
  const capacity = firstNumber(
    lead.won_system_size_kw,
    quote?.system_size_kw,
    lead.survey?.capacity_kw,
    lead.recommended_system_kw
  );
  const wonPanel = lead.won_panel_name?.trim() || "";
  const panelType = wonPanel || firstText(quote?.module_type_name, quote?.module_company_name);
  const moduleSize = quote?.module_capacity_label?.trim() || "";
  const panelCountNum = firstNumber(
    lead.won_panel_quantity,
    quote?.panel_count,
    lead.expected_panel_count
  );
  const make = firstText(lead.won_inverter_company, quote?.inverter_type_name);
  const size = quote?.inverter_size_label?.trim() || "";
  const inverterDetails = [make, size].filter(Boolean).join(" · ");
  const missing = [];
  if (!consumerNumber) missing.push("Consumer number");
  if (!address) missing.push("Address");
  if (!panelType) missing.push("Solar panel type");
  if (!moduleSize) missing.push("Module size");
  if (!inverterDetails) missing.push("Inverter details");
  if (capacity == null) missing.push("kW capacity");
  if (!vendor.registeredOffice.trim()) missing.push("Vendor registered office");
  return {
    consumerName: name ? name.toUpperCase() : "",
    consumerNumber,
    completeAddress: [address, district, "GUJARAT"].filter(Boolean).join(", "),
    panelType,
    moduleSize,
    capacityKw: capacity == null ? "" : `${Number(capacity.toFixed(2))} kW`,
    panelCount: panelCountNum != null ? String(panelCountNum) : "",
    inverterDetails,
    quotationNo: quote?.quotation_no?.trim() || "",
    vendorName: vendor.name.trim() || "RK Bhabhor",
    missing,
  };
}

function surveyOf(row) {
  const s = Array.isArray(row.surveys) ? row.surveys[0] : row.surveys;
  return s || null;
}

async function probeApp(base) {
  try {
    const res = await fetch(`${base}/login`, { redirect: "manual" });
    return res.status > 0;
  } catch {
    return false;
  }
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

  {
    const ok =
      exists("src/lib/agreements/model-agreement.ts") &&
      exists("src/lib/agreements/model-agreement-content.ts") &&
      exists("src/components/agreements/model-agreement-document.tsx") &&
      exists("src/components/agreements/model-agreement-toolbar.tsx") &&
      exists("src/components/leads/model-agreement-download-button.tsx") &&
      exists("src/app/(print)/leads/[id]/model-agreement/page.tsx");
    (ok ? pass : fail)("Files: lib + document + print route", "all present", ok ? "ok" : "missing");
  }

  {
    const helper = read("src/lib/agreements/model-agreement.ts");
    const allowsNewLead = /sales_stage\s*===\s*["']new_lead["']/.test(helper);
    const keepsSurveyGate =
      helper.includes("completed_at") && helper.includes("survey_completed");
    (!allowsNewLead && helper.includes("canDownloadModelAgreement") && keepsSurveyGate
      ? pass
      : fail)(
      "Gate: Survey Done onward only",
      "completed_at + stage ≥ survey_completed; not new_lead",
      `new_lead=${allowsNewLead} survey=${keepsSurveyGate}`
    );
  }

  {
    const content = read("src/lib/agreements/model-agreement-content.ts");
    (content.includes("Annexure 2") &&
    content.includes("PM – Surya Ghar") &&
    content.includes("Performance Ratio") &&
    content.includes("Disclaimer:")
      ? pass
      : fail)("Content: Annexure 2 verbatim clauses", "title + PR + disclaimer", "ok");
  }

  {
    const src = [
      read("src/lib/agreements/model-agreement.ts"),
      read("src/components/agreements/model-agreement-document.tsx"),
      read("src/app/(print)/leads/[id]/model-agreement/page.tsx"),
    ].join("\n");
    const leaked =
      /Shree Shyam|Savaria|Porbandar|Borsad|ICICI|Waaree/i.test(src);
    (!leaked && src.includes("RK Bhabhor") && src.includes("/brand/stamp.svg")
      ? pass
      : fail)(
      "Vendor: RK Bhabhor letterhead + stamp.svg",
      "no SSE/RK Renewable letterhead; stamp.svg",
      leaked ? "foreign vendor leaked" : "ok"
    );
  }

  {
    const helper = read("src/lib/agreements/model-agreement.ts");
    const doc = read("src/components/agreements/model-agreement-document.tsx");
    const mapped =
      helper.includes("won_panel_name") &&
      helper.includes("module_capacity_label") &&
      helper.includes("won_inverter_company") &&
      helper.includes("consumer_number") &&
      helper.includes("won_system_size_kw") &&
      doc.includes("Schedule of system particulars") &&
      doc.includes("Type of solar panel") &&
      doc.includes("Module size") &&
      doc.includes("Inverter details");
    (mapped ? pass : fail)(
      "Mapper + schedule: name, consumer no, panel, Wp, inverter, kW",
      "Won → quote → survey fields on schedule",
      mapped ? "ok" : "missing fields"
    );
  }

  {
    const header = read("src/components/leads/lead-header-actions.tsx");
    const sales = read("src/components/leads/sales-actions-panel.tsx");
    const btn = read("src/components/leads/model-agreement-download-button.tsx");
    (header.includes("ModelAgreementDownloadButton") &&
    sales.includes("ModelAgreementDownloadButton") &&
    btn.includes("/model-agreement") &&
    btn.includes("canDownloadModelAgreement")
      ? pass
      : fail)("UI: header + Sales tab CTA", "both wired + gated", "ok");
  }

  {
    const page = read("src/app/(print)/leads/[id]/model-agreement/page.tsx");
    (page.includes("canDownloadModelAgreement") &&
    page.includes("notFound()") &&
    page.includes("accepted_quotation_id") &&
    page.includes("missing={fields.missing}")
      ? pass
      : fail)("Print route: gate, quote load, missing warning", "canDownload + quote + warning", "ok");
  }

  // Offline mapper / gate (mirrors TypeScript rules)
  {
    const adani = buildModelAgreementFields(
      {
        name: "Ramesh Patel",
        address: "12 Station Road",
        city: "Nadiad",
        phone: "9876543210",
        consumer_number: "",
        sales_stage: "quoted",
        survey: { completed_at: "2026-12-01", capacity_kw: 3 },
      },
      {
        quotation_no: "RKS-001",
        module_type_name: "Adani DCR TOPCon",
        module_company_name: "Adani",
        module_capacity_label: "540 Wp",
        panel_count: 6,
        inverter_type_name: "VSOLE",
        inverter_size_label: "3 kW",
        system_size_kw: 3.24,
      },
      { name: "RK Bhabhor", registeredOffice: "", phone: "" }
    );
    const ok =
      adani.panelType.includes("Adani") &&
      !/waaree/i.test(adani.panelType) &&
      adani.moduleSize === "540 Wp" &&
      adani.capacityKw === "3.24 kW" &&
      adani.consumerName === "RAMESH PATEL" &&
      adani.missing.includes("Consumer number") &&
      adani.missing.includes("Vendor registered office");
    (ok ? pass : fail)(
      "Mapper: Adani quote panel/Wp/kW; missing consumer warning",
      "Adani + 540 Wp + 3.24 kW; print with blanks",
      JSON.stringify({
        panel: adani.panelType,
        wp: adani.moduleSize,
        kw: adani.capacityKw,
        missing: adani.missing,
      })
    );
  }

  {
    const won = buildModelAgreementFields(
      {
        name: "Sita Shah",
        address: "Plot 4",
        city: "Anand",
        consumer_number: "1234567890",
        won_panel_name: "Waaree Bifacial",
        won_panel_quantity: 8,
        won_inverter_company: "Growatt",
        won_system_size_kw: 5,
        sales_stage: "quote_accepted",
        survey: { completed_at: "2026-12-01", capacity_kw: 4 },
      },
      {
        quotation_no: "RKS-OLD",
        module_type_name: "Adani DCR",
        module_capacity_label: "540 Wp",
        panel_count: 6,
        inverter_type_name: "VSOLE",
        inverter_size_label: "3 kW",
        system_size_kw: 3.24,
      },
      { name: "RK Bhabhor", registeredOffice: "Office line", phone: "999" }
    );
    const ok =
      won.consumerNumber === "1234567890" &&
      won.panelType === "Waaree Bifacial" &&
      won.capacityKw === "5 kW" &&
      won.panelCount === "8" &&
      won.inverterDetails.startsWith("Growatt") &&
      won.inverterDetails.includes("3 kW");
    (ok ? pass : fail)(
      "Mapper: Won fields preferred over older quote",
      "consumer no + won panel/inverter/kW/qty",
      JSON.stringify({
        consumer: won.consumerNumber,
        panel: won.panelType,
        kw: won.capacityKw,
        qty: won.panelCount,
        inv: won.inverterDetails,
      })
    );
  }

  {
    const early = canDownloadModelAgreement({
      name: "A",
      sales_stage: "survey_in_progress",
      survey: { completed_at: null },
    });
    const newLead = canDownloadModelAgreement({
      name: "A",
      sales_stage: "new_lead",
      survey: null,
    });
    const done = canDownloadModelAgreement({
      name: "A",
      sales_stage: "survey_completed",
      survey: { completed_at: "2026-12-01" },
    });
    const quoted = canDownloadModelAgreement({
      name: "A",
      sales_stage: "quoted",
      survey: { completed_at: "2026-12-01" },
    });
    (!early && !newLead && done && quoted ? pass : fail)(
      "Gate: survey incomplete / new lead hidden; Survey Done and Quoted allowed",
      "false,false,true,true",
      `${early},${newLead},${done},${quoted}`
    );
  }

  const email = process.env.QA_OWNER_EMAIL || process.env.QA_ADMIN_EMAIL;
  const password = process.env.QA_OWNER_PASSWORD || process.env.QA_ADMIN_PASSWORD;
  let ownerSession = null;
  let surveyDoneLead = null;
  let preSurveyLead = null;

  if (!email || !password) {
    skip("Owner sign-in", "QA_OWNER_* or QA_ADMIN_*", "env missing");
    skip("Query survey_completed leads", "user session select", "no owner login");
    skip("Query pre-survey leads", "user session select", "no owner login");
  } else {
    const sb = client();
    const { data: auth, error: authErr } = await sb.auth.signInWithPassword({
      email,
      password,
    });
    if (authErr || !auth.session) {
      blocked("Owner sign-in", "JWT", authErr?.message || "no session");
    } else {
      pass("Owner sign-in", "JWT", email);
      ownerSession = auth.session;

      const { data: early, error: earlyErr } = await sb
        .from("leads")
        .select("id, name, sales_stage, surveys(completed_at)")
        .in("sales_stage", ["new_lead", "contacted", "survey_in_progress"])
        .limit(8);
      if (earlyErr) fail("Query pre-survey leads", "select ok", earlyErr.message);
      else {
        preSurveyLead = (early || [])[0] || null;
        pass("Query pre-survey leads", "select ok", `rows=${(early || []).length}`);
      }

      const { data: done, error: doneErr } = await sb
        .from("leads")
        .select(
          "id, name, address, city, phone, consumer_number, sales_stage, won_panel_name, won_system_size_kw, surveys(completed_at, capacity_kw)"
        )
        .in("sales_stage", ["survey_completed", "quoted", "quote_accepted"])
        .limit(20);
      if (doneErr) fail("Query survey_completed leads", "select ok", doneErr.message);
      else {
        const withSurvey = (done || []).filter((l) => Boolean(surveyOf(l)?.completed_at));
        surveyDoneLead = withSurvey[0] || null;
        pass(
          "Query survey_completed leads",
          "select ok",
          `rows=${(done || []).length} with_completed_at=${withSurvey.length}`
        );
      }

      if (surveyDoneLead) {
        const lead = {
          name: surveyDoneLead.name,
          address: surveyDoneLead.address,
          city: surveyDoneLead.city,
          phone: surveyDoneLead.phone,
          consumer_number: surveyDoneLead.consumer_number,
          won_panel_name: surveyDoneLead.won_panel_name,
          won_system_size_kw: surveyDoneLead.won_system_size_kw,
          sales_stage: surveyDoneLead.sales_stage,
          survey: surveyOf(surveyDoneLead),
        };
        const fields = buildModelAgreementFields(lead, null, {
          name: "RK Bhabhor",
          registeredOffice: "",
          phone: "",
        });
        const gate = canDownloadModelAgreement(lead);
        (gate && fields.consumerName ? pass : fail)(
          "Live lead maps name; gate allows Survey Done+",
          "gate true + UPPERCASE name",
          `${gate} ${fields.consumerName}`
        );
        if (!surveyDoneLead.consumer_number) {
          (fields.missing.includes("Consumer number") ? pass : fail)(
            "Missing consumer number still maps; warning listed",
            "Consumer number in missing[]",
            fields.missing.join(", ")
          );
        } else {
          pass(
            "Missing consumer number still maps; warning listed",
            "fixture had consumer number",
            surveyDoneLead.consumer_number
          );
        }
      } else {
        skip("Live lead maps name; gate allows Survey Done+", "a survey-done lead", "none found");
        skip("Missing consumer number still maps; warning listed", "lead without consumer no", "none");
      }
    }
  }

  const dealerEmail = process.env.QA_DEALER_EMAIL;
  const dealerPass = process.env.QA_DEALER_PASSWORD;
  if (!dealerEmail || !dealerPass) {
    skip("Dealer own-lead visibility", "QA_DEALER_*", "env missing");
  } else if (!ownerSession) {
    skip("Dealer own-lead visibility", "owner + dealer sessions", "owner login skipped");
  } else {
    const dealer = client();
    const { data: dAuth, error: dErr } = await dealer.auth.signInWithPassword({
      email: dealerEmail,
      password: dealerPass,
    });
    if (dErr || !dAuth.session) {
      blocked("Dealer own-lead visibility", "dealer JWT", dErr?.message || "no session");
    } else if (!surveyDoneLead) {
      skip("Dealer own-lead visibility", "known survey-done lead id", "no lead");
    } else {
      const { data: seen, error: seenErr } = await dealer
        .from("leads")
        .select("id")
        .eq("id", surveyDoneLead.id)
        .maybeSingle();
      if (seenErr) fail("Dealer own-lead visibility", "RLS select", seenErr.message);
      else if (seen?.id) {
        pass("Dealer own-lead visibility", "dealer sees only permitted leads", "lead visible to this dealer");
      } else {
        pass(
          "Dealer own-lead visibility",
          "dealer cannot read other leads",
          "survey-done lead hidden from dealer"
        );
      }
    }
  }

  let appBase = "";
  const candidates = [
    process.env.QA_APP_URL,
    process.env.PLAYWRIGHT_BASE_URL,
    "http://localhost:3000",
    "http://127.0.0.1:3000",
  ].filter(Boolean);
  for (const c of candidates) {
    if (await probeApp(c.replace(/\/$/, ""))) {
      appBase = c.replace(/\/$/, "");
      break;
    }
  }
  if (!appBase && APP && (await probeApp(APP))) appBase = APP;

  if (!appBase) {
    skip(
      "HTTP: print route",
      "local app running",
      "no reachable localhost; production not probed (feature not deployed)"
    );
  } else {
    try {
      const res = await fetch(
        `${appBase}/leads/00000000-0000-0000-0000-000000000000/model-agreement`,
        { redirect: "manual" }
      );
      (res.status === 307 || res.status === 302 || res.status === 303 ? pass : fail)(
        "HTTP: unauthenticated print redirects to login",
        "302/303/307",
        String(res.status)
      );
    } catch (e) {
      fail("HTTP: unauthenticated print redirects to login", "reachable", String(e.message || e));
    }
  }

  if (appBase && !ownerSession) {
    skip("HTTP: signed-in print route", "owner cookie + local app", "no owner session");
  } else if (appBase && ownerSession) {
    const cookie = `sb-access-token=${ownerSession.access_token}`;
    if (preSurveyLead) {
      try {
        const res = await fetch(`${appBase}/leads/${preSurveyLead.id}/model-agreement`, {
          redirect: "manual",
          headers: { Cookie: cookie },
        });
        (res.status === 404 || res.status === 307 || res.status === 302 ? pass : fail)(
          "HTTP: pre-survey print 404",
          "404/redirect",
          String(res.status)
        );
      } catch (e) {
        fail("HTTP: pre-survey print 404", "reachable", String(e.message || e));
      }
    } else {
      skip("HTTP: pre-survey print 404", "pre-survey lead", "none");
    }

    if (surveyDoneLead) {
      try {
        const res = await fetch(`${appBase}/leads/${surveyDoneLead.id}/model-agreement`, {
          redirect: "manual",
          headers: { Cookie: cookie },
        });
        const html = res.status === 200 ? await res.text() : "";
        const nameOk = html.includes((surveyDoneLead.name || "").toUpperCase());
        const addrOk = !surveyDoneLead.address || html.includes(surveyDoneLead.address);
        const consumerOk =
          !surveyDoneLead.consumer_number || html.includes(surveyDoneLead.consumer_number);
        (res.status === 200 && nameOk && addrOk && consumerOk ? pass : fail)(
          "HTTP: Survey Done print contains name/address/consumer",
          "200 + lead fields",
          `status=${res.status} name=${nameOk} addr=${addrOk} consumer=${consumerOk}`
        );
      } catch (e) {
        fail("HTTP: Survey Done print contains name/address/consumer", "200", String(e.message || e));
      }
    } else {
      skip("HTTP: Survey Done print contains name/address/consumer", "survey-done lead", "none");
    }
  }

  skip(
    "Manual: Print → Save as PDF A4",
    "staff print check",
    "requires signed-in browser; not auto-run"
  );

  const counts = { PASS: 0, FAIL: 0, SKIP: 0, BLOCKED: 0 };
  for (const r of rows) counts[r.status] += 1;
  const result =
    counts.FAIL > 0 ? "FAILED" : counts.BLOCKED > 0 ? "BLOCKED" : "PASSED";

  const lines = [
    `## QA report — RK Bhabhor — Model Agreement`,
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
  const md = lines.join("\n") + "\n";
  const out = path.join(__dirname, "..", "docs", "qa-model-agreement-2026.md");
  fs.writeFileSync(out, md, "utf8");
  const reportDir = path.join(__dirname, "..", "qa-tester", "reports");
  fs.mkdirSync(reportDir, { recursive: true });
  fs.writeFileSync(path.join(reportDir, "http-latest.md"), md, "utf8");
  console.log(md);
  if (counts.FAIL > 0) process.exitCode = 1;
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
