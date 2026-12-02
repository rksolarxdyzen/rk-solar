# Image 2 — Service / Maintenance section load failure

**File:** `02-service-section-error.png`  
**Source URL:** signed hub-project-files object `7e6a2a1a-c05d-484c-958e-21cdbec919f6-image.png`  
**Caption (stakeholder):** Service section is showing error

## Screen region

- Full browser viewport for active tab **dyzen**
- URL: `dyzen.zonicks.com/maintenance`
- Purple Chrome bar: “Sharing this tab to meet.google.com” (Meet screen-share session; incidental to the bug)

## UI visible

- Solid black page background (no CRM chrome / sidebar / form rendered)
- Centered white error block:
  - Warning triangle (exclamation) icon
  - Title: **This page couldn’t load**
  - Subtitle: **Reload to try again, or go back.**
  - Buttons: **Reload** (filled white) · **Back** (outline)

## Error text (exact)

- `This page couldn’t load`
- `Reload to try again, or go back.`

No app-level toast, field validation, or API error string is shown — this is a **route/page crash / Next.js (or framework) failure shell**, not an inline Service form validation message.

## Annotation implications (revise plan)

| Stakeholder ask | What screenshot supports | Product implication |
|---|---|---|
| “Service section is showing error” | `/maintenance` fails to hydrate/render | Treat as **bugfix**: Service/Maintenance navigation target is broken; investigate client crash, missing export, bad dynamic import, or server error on that route before any Service UX polish |

## Notes

- Stakeholder language “Service section” maps to the app’s **Maintenance** route (`/maintenance`) in this branded build.
- Other open tabs (WhatsApp, Zonicks Hub, Razorpay, RK Bhabhor, Meet) are context only — not part of the defect UI.
