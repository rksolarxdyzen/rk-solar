## QA report — RK Bhabhor — Model Agreement
- Result: PASSED
- Env: https://vmuymmlsjoqglrkldmzp.supabase.co · schema `public`
- Auth: user sessions only (no service_role)
- Cases: 11 passed / 0 failed / 6 skipped / 0 blocked

| # | Case | Expected | Actual | Verdict |
|---|------|----------|--------|---------|
| 1 | Files: lib + document + print route | all present | ok | PASS |
| 2 | Gate: Survey Done onward only | completed_at + stage ≥ survey_completed; not new_lead | new_lead=false survey=true | PASS |
| 3 | Content: Annexure 2 verbatim clauses | title + PR + disclaimer | ok | PASS |
| 4 | Vendor: RK Bhabhor letterhead + stamp.svg | no SSE/RK Renewable letterhead; stamp.svg | ok | PASS |
| 5 | Mapper + schedule: name, consumer no, panel, Wp, inverter, kW | Won → quote → survey fields on schedule | ok | PASS |
| 6 | UI: header + Sales tab CTA | both wired + gated | ok | PASS |
| 7 | Print route: gate, quote load, missing warning | canDownload + quote + warning | ok | PASS |
| 8 | Mapper: Adani quote panel/Wp/kW; missing consumer warning | Adani + 540 Wp + 3.24 kW; print with blanks | {"panel":"Adani DCR TOPCon","wp":"540 Wp","kw":"3.24 kW","missing":["Consumer number","Vendor registered office"]} | PASS |
| 9 | Mapper: Won fields preferred over older quote | consumer no + won panel/inverter/kW/qty | {"consumer":"1234567890","panel":"Waaree Bifacial","kw":"5 kW","qty":"8","inv":"Growatt · 3 kW"} | PASS |
| 10 | Gate: survey incomplete / new lead hidden; Survey Done and Quoted allowed | false,false,true,true | false,false,true,true | PASS |
| 11 | Owner sign-in | QA_OWNER_* or QA_ADMIN_* | env missing | SKIP |
| 12 | Query survey_completed leads | user session select | no owner login | SKIP |
| 13 | Query pre-survey leads | user session select | no owner login | SKIP |
| 14 | Dealer own-lead visibility | QA_DEALER_* | env missing | SKIP |
| 15 | HTTP: unauthenticated print redirects to login | 302/303/307 | 307 | PASS |
| 16 | HTTP: signed-in print route | owner cookie + local app | no owner session | SKIP |
| 17 | Manual: Print → Save as PDF A4 | staff print check | requires signed-in browser; not auto-run | SKIP |

Notes: `npx tsc --noEmit` passed. Local `next dev` on `:3055` redirected unauthenticated `/leads/.../model-agreement` to `/login`. Signed-in print and A4 Save as PDF were not exercised because `QA_OWNER_*` is not in `.env.local`. Letterhead address is still blank in brand tokens, so the toolbar will warn **Vendor registered office** until quotation template `companyAddress` is saved.
