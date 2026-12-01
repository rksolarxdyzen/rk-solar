# RK Bhabhor — Logo branding plan

**App:** `Apps/RK-Solar`  
**Brand:** RK Bhabhor  
**Document version:** v1.0.0  
**Date:** 2026-12-01  
**Status:** Ready to implement (awaiting build kickoff)  
**Asset source:** Client logo (JPG) — RK mark + “RK BHABHOR / SOLAR” + tagline *Harness the Sun. Power Your Future.*  
**Related:** `src/lib/brand.ts`, `src/lib/quotations/brand.ts`, `playbooks/branding-deliverables.md`, `playbooks/pwa-install.md`

---

## 1. Goal

Replace the current **text-only** RK Bhabhor wordmark with the supplied **official logo** across staff CRM, portal, login, ad landing, quotations/PDFs, PWA icons, and inventory challans — without breaking template overrides or Dyzen “powered by” credit.

**Success looks like:** every primary branded surface shows the real logo (or a sized crop of it); empty `logo.primary` / “text wordmark” paths are gone; PWA icons are derived from the RK mark; sync/deploy only when asked.

---

## 2. Audit — current state (2026-12-01)

### 2.1 Brand tokens

| File | Finding |
|------|---------|
| `src/lib/brand.ts` | Name/tagline only — **no logo paths** |
| `src/lib/quotations/brand.ts` | `logo.primary: ""` with comment *Empty = text wordmark* |
| Knowledge card `Solar-Ops-Knowledge/apps/rk-solar.md` | Documents **text-only** brand + simple RK glyph PWA icons |
| Colors | CRM/quotes still `#3158a6` / `#e87a1a` (KT-derived). Logo art uses deeper navy + sun orange/gold — **close enough**; full palette retheme is **out of scope** unless requested |

### 2.2 Surfaces using text / empty logo today

| Surface | Mechanism | Notes |
|---------|-----------|--------|
| Staff shell sidebar | `BrandMark` → text `RK Bhabhor` / `RK` | `src/components/brand/brand-mark.tsx` |
| Login | `BrandMark` | `src/app/login/page.client.tsx` |
| Customer portal | `BrandMark` | `src/components/portal/portal-dashboard.tsx` |
| Ads inbox header | Plain `{BRAND.name}` text | `src/app/ads/page.tsx` |
| Ads login | Plain `{BRAND.name}` text | `src/app/ads/login/page.client.tsx` |
| Ad landing `/go` | Text brand in hero | `src/components/ads/landing-page.tsx` |
| Quotation cover + page chrome | `CompanyLogoMark` → falls back to text when `logoUrl` / `primary` empty | `company-logo-mark.tsx`, cover, proposal pages |
| Appliance / BOM quotes | Same `CompanyLogoMark` | |
| Inventory challan PDF | Explicitly skips logo (*text-branded*) | `api/inventory/challans/[id]/pdf/route.ts` |
| Template editor | Optional `logoUrl` upload; placeholder says leave blank for wordmark | Still allow override after default logo ships |
| Watermark | Text opacity watermark | `brand-watermark.tsx` — keep text or switch to faint mark (decide in slice C) |
| Stamp | Separate signature SVG on thanks page | **Keep** — not replaced by company logo |

### 2.3 Existing `public/brand/` assets

| Asset | Role today |
|-------|------------|
| `icon-192.png` / `icon-512.png` / `apple-touch-icon.png` / `favicon-48.png` | Tiny generic **RK** glyph on blue |
| `cover-home.jpg` / `non-solar-cover.jpg` | Proposal / landing photos — **keep** |
| `stamp.svg` | Quotation thanks stamp — **keep** |
| BOM / generic SVGs | Catalogue — **unchanged** |

### 2.4 Gaps vs new logo

1. No full logo file in `public/brand/`.  
2. `BrandMark` cannot render an image.  
3. Quotation `logo.primary` empty → PDFs/print stay text.  
4. PWA / favicon not derived from the new mark.  
5. Public ad landing still text-only brand (weak brand test).  
6. Docs/knowledge still say “text-only”.

---

## 3. Locked decisions

| Decision | Choice |
|----------|--------|
| Source of truth for UI logo | `BRAND.logo.primary` (quotations brand) + shared paths used by `BrandMark` |
| Default company logo on quotes | Set `logo.primary` to stacked/full logo; template `logoUrl` may still override |
| Nav / compact chrome | Use **horizontal or mark crop** (not full stacked + tagline) so sidebar/login stay clean |
| PWA icons | Crop **RK mark** (sun + panel) on white or transparent; regenerate 192 / 512 / apple / favicon |
| Color tokens | **Keep** `#3158a6` / `#e87a1a` for v1 (no global CSS retheme) |
| Marketing tagline | Store logo tagline as optional `marketingTagline` for landing/footer; CRM `tagline` stays ops-oriented |
| Stamp | Unchanged |
| Letterhead bank/QR/address | Still blank until client supplies — logo does not fill those |
| Transparent master | Prefer **PNG with transparent background** exported from the JPG (knock out white) for overlays on blue login panels |

---

## 4. Asset pipeline (do first)

Place masters under `public/brand/`:

| File | Use |
|------|-----|
| `logo-full.png` | Stacked logo + SOLAR + tagline (login large, quote cover, `/go` hero) |
| `logo.png` / `logo-horizontal.png` | Wordmark row or compact full without oversized tagline (shell, portal header) |
| `logo-mark.png` | RK + sun + panel only (sidebar collapsed, favicon source) |
| `icon-192.png`, `icon-512.png` | PWA (from mark, padded for maskable) |
| `apple-touch-icon.png`, `favicon-48.png`, `favicon.ico` | Browser / iOS |
| Keep source | `logo-source.jpg` (optional, gitignored or docs-only) — original client file |

**Export rules**

- Max width ~1200px for full; mark ~512px square.  
- Flatten for print PDFs (PNG, not SVG unless redrawn).  
- After export, spot-check on navy (`#3158a6`) and white backgrounds.

Wire paths in `src/lib/quotations/brand.ts`:

```ts
logo: {
  primary: "/brand/logo-full.png",   // or horizontal if cover needs shorter height
  // …
  icon: "/brand/logo-mark.png",
  login: "/brand/logo-full.png",
}
```

Expose the same paths from `src/lib/brand.ts` (or re-export) so CRM shell does not import quotations brand only.

---

## 5. Code changes by surface

### Slice A — Assets + tokens

1. Add processed PNGs to `public/brand/`.  
2. Set `BRAND.logo.primary` (+ `icon` / `login` if used).  
3. Update `.env.example` / README only if they mention text-only logo.  
4. Update knowledge card + `memory/app-deltas.md` when shipped.

### Slice B — `BrandMark` + shell / login / portal

1. Refactor `BrandMark` to render `<img src={…}>` when logo URL set; keep text fallback.  
2. Variants: `full` → horizontal/full logo; `mark` → mark-only.  
3. Login, app shell, portal: use image; tune `imageClassName` heights (e.g. shell ~32–40px, login ~72–96px).  
4. Ads login + ads inbox header: use `BrandMark` instead of raw text.

### Slice C — Quotations / print / challan

1. `CompanyLogoMark` already prefers `BRAND.logo.primary` — verify cover + page chrome sizing (`.sp-cover-v9-logo`, `.sp-page-logo`).  
2. Cover: full logo may need CSS max-height (~72–96px) so it does not crush the hero.  
3. Challan PDF: load `logo.primary` like other brands (remove “text-branded” early return).  
4. Template editor copy: default is now company logo; blank override still allowed.  
5. Watermark: optional faint mark — default **keep text watermark** to avoid muddy PDFs.

### Slice D — Ad landing `/go`

1. Hero brand: logo image (full or horizontal), not plain text.  
2. Keep brand-first / full-bleed rules from `plan-ad-landing-2026.md`.  
3. Optional one-line tagline under logo from logo art.

### Slice E — PWA + metadata

1. Replace icons; bump `theme_color` only if desired (keep `#3158a6`).  
2. `layout.tsx` / `manifest.webmanifest` / `app/manifest.ts` icons already point at `/brand/icon-*` — replace files in place.  
3. Hard-refresh / reinstall PWA to see icons.

### Slice F — QA + ship

1. Visual pass: login, `/`, portal, `/go`, quote print preview, challan PDF, ads login.  
2. Sync + deploy **only when asked**.  
3. Update `Solar-Ops-Knowledge/apps/rk-solar.md` (drop “text-only”).

---

## 6. Out of scope (v1)

- Redrawing logo as SVG.  
- Changing CRM primary/accent CSS variables app-wide.  
- Filling blank bank / QR / address letterhead.  
- Replacing quotation **stamp** with company logo.  
- Rebranding BOM product photos.

---

## 7. Risk notes

| Risk | Mitigation |
|------|------------|
| JPG white box on blue login panel | Export transparent PNG |
| Full stacked logo too tall in sidebar | Use horizontal / mark in shell; full on login & cover only |
| Maskable PWA crops sun rays | Add safe padding in 192/512 exports |
| Old cached icons | New filenames optional (`icon-192-v2.png`) or cache-bust via reinstall |
| Template DB rows with empty `logoUrl` | App falls back to `BRAND.logo.primary` — no migration required |

---

## 8. Implementation order

| Slice | Deliverable | Done when |
|-------|-------------|-----------|
| **A** | PNG set + brand paths | Files load under `/brand/…`; tokens non-empty |
| **B** | BrandMark + login/shell/portal/ads chrome | No text-only mark on those routes |
| **C** | Quotes + challan | Print/PDF show logo; sizing sane on A4 |
| **D** | `/go` | Logo in hero; mobile readable |
| **E** | PWA/favicon | Icons updated |
| **F** | Docs + QA + deploy-if-asked | Knowledge card updated; visual checklist PASS |

---

## 9. Quick visual QA checklist

- [ ] Login (desktop + mobile): logo clear on navy panel and white form side  
- [ ] Sidebar: logo legible ~36px height, no overflow  
- [ ] Portal home: logo matches staff  
- [ ] `/go`: brand-first, logo not crushed  
- [ ] Solar proposal cover + inner page header  
- [ ] Appliance quote header  
- [ ] Challan PDF header  
- [ ] PWA install icon on phone  
- [ ] Favicon in browser tab  
- [ ] Stamp on thanks page still present  

---

## 10. Kickoff prompt

When approved to build:

```text
Follow Apps/RK-Solar/docs/plan-logo-branding-2026.md.
Import the supplied RK Bhabhor logo, export public/brand PNG variants, wire BRAND.logo.primary, upgrade BrandMark, quotations, /go, ads chrome, challan PDF, and PWA icons. Do not retheme global colors or replace stamp. Sync/deploy only if asked.
```
