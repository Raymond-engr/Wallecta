# Custom 404 — handoff

Built from `FRONTEND_FIGMA_RECONCILIATION.md` section 2 (row: Custom 404 page). No Figma frame exists, so the page inherits the landing visual world (themed tokens, soft brand glow).

## Done

- `src/app/not-found.tsx` — route file: exports metadata (`Page not found`) and renders the view.
- `src/components/not-found/not-found-view.tsx` — self-contained **server** component (no client imports).
- Wrapped in `LandingShell`, so it follows light/dark tokens like the landing page.
- Header: Wallecta logo (light/dark assets) and a `Home` link.
- Hero: hollow-ring `404` (the missing page is the gap in the zero), `h1` "This page has gone missing.", short recovery copy.
- Actions: "Back to home" (`cta`) and "Go to dashboard" (`ctaOutline`).
- "Popular destinations" quick links (five): Airtime & Data, Electricity bills, TV & Cable subscription, Gift Cards, Support. Dashboard/Wallet are omitted on purpose because the primary action already goes to the dashboard.
- Floating 3D `auth/coin-left.png` accent (transfer-arrows coin, "value took a wrong turn") shown from xl up.
- Responsive from 360px; single authored motion (arrow nudge on link hover).

## Why a server component

The root `app/not-found.tsx` ships with every route and loads its client imports app-wide (Next 16 docs, `file-conventions/not-found.md`). So it does **not** reuse `SiteNav` / `ThemeToggle`; the logo is re-rendered with `next/image` instead.

## Remaining / follow-ups

- The two bills quick links point at `/bills?category=electricity` and `/bills?category=cable`, matching the sidebar and dashboard quick actions. `/bills` is not built yet, so it will resolve here until that page ships.
- If a designer draws a real 404 frame later, replace the hero block and keep the quick-link set.
- `FEATURE_VIRTUAL_CARDS` off and `SURFACE_RESTRICTED` still route users here by design (see reconciliation §3.3 and RTK guide) — no change needed.

## Questions for the designer

- Approve the copy ("This page has gone missing.", "Popular destinations")?
- Should the quick-link set be personalized for signed-in users (e.g. show Crypto only when the flag is on)?

## Differences from Figma

- No Figma source; built from existing landing tokens/components per reconciliation §7.
