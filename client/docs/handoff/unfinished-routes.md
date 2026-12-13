# Unfinished & Uncreated Routes

Several services listed in `FRONTEND_FIGMA_RECONCILIATION.md` are wired into the navigation (Dashboard Services grid, Mobile `More` bottom sheet, and Desktop sidebar) and intentionally point to their target flat paths, which currently resolve to **404** until their pages are built.

## Uncreated Service Routes (Currently 404)

| Service | Target Route | Scope / Notes from Reconciliation Doc |
|---|---|---|
| Virtual Cards | `/cards` | USD/NGN card viewer, fund sheet, freeze toggle, PIN reveal modal (gated by `FEATURE_VIRTUAL_CARDS` + Tier 2 KYC). |
| Bills & Utilities | `/bills` | Electricity, Cable TV, Betting, Exam Pins, and International Airtime (or tabbed under `/airtime` pending decision). |
| Travel eSIMs | `/esim` | Country/plan selection, compatibility checklist, QR + LPA/SM-DP+ activation, Apple one-tap install, top-up. |
| Flights | `/flights` | Search, fare re-check, passenger biodata, booking, PDF ticket download. |

## Other Uncreated Routes Referenced in Docs

- `/kyc` — Tier 0 / 1 / 2 KYC upgrade flow and modal (currently linked to `/profile` from the dashboard strip).
- `/delete-account` — Standalone public account deletion info/request page.
- `/admin` — RBAC admin dashboard (`SUPER_ADMIN`, `FINANCE_OPS`, `KYC_SUPPORT`).
- ~~Custom `src/app/not-found.tsx`~~ — Built. Branded 404 with Wallecta quick links (see `docs/handoff/not-found.md`).
