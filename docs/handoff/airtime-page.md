# Handoff: Airtime & Data page (`/airtime`)

Source: Figma file `QOO2CoD2JYMiHX3jEChfoX`, node `77:3015`. Read `CONTINUE.md` and `client/CONVENTIONS.md` first.
Uses the shared `(app)` shell: the sidebar, search bar and avatar in the frame are `AppShell`, and the "Airtime & Data"
nav item (`/airtime`) lights up by itself.

## Done
- Page `src/app/(app)/airtime/page.tsx` and 9 components + `data.ts` + `styles.ts` in `client/src/components/airtime/`:
  `hero`, `purchase-panel` (client), `popular-networks`, `popular-data-plans`, `recent-purchases` (client),
  `usage-card`, `quick-actions`, `security-note`, `refer-earn`, plus `network-logo`.
- `src/lib/validations/airtime.ts`: one zod `purchaseSchema`, discriminated on `kind` (`airtime` | `data`).
- Purchase panel: Airtime / Data switch (`aria-pressed`), network select with logo, phone field (+234, digits only, a leading 0 is
  dropped), amount field with five quick-amount chips and "Custom Amount", Continue. Errors follow `login-form.tsx`
  (`role="alert"`, first invalid field focused).
- Deep links: the hero buttons, network tiles, plan "Buy" buttons and quick actions link to `/airtime?tab=...&network=...&plan=...#purchase`.
  `page.tsx` reads them and passes the starting state to `PurchasePanel`. This makes the page render on request
  instead of being prerendered (it awaits `searchParams`).
- Right column reuses `card`, `StatusBadge` and `gift-cards/security.png`. Nothing in `components/app/` or `ui/` was touched.
- `typecheck` and `lint` pass. `/airtime` and `/airtime?tab=data&network=glo&plan=glo-5gb-30d` return 200 in `next dev`
  and the Data tab renders with the Glo plan list.

## Remaining
- **Run `./fetch-airtime-assets.sh`** from the repo root. Until then the four network logos and the Nigeria flag are broken
  images (rows are in `client/public/images/ASSETS.md`).
- **Not checked visually.** The sandbox has no Figma assets and no Google Fonts, so there is no screenshot or pixel
  comparison against the frame yet. Check 1440, 1280, 1024, 390 and 360px.
- Logo fit per network (`fit` in `data.ts`) is estimated from the Figma offsets: MTN and Glo fill the circle, Airtel has about 6%
  padding, 9mobile about 19%. Adjust once the real files are in.
- Continue only validates, then shows a toast. The confirmation step and the purchase request
  (`src/services/airtime.ts`, then `purchaseSchema` values to the API) are not designed or built. TODO in `purchase-panel.tsx`.
- Every number, name and transaction is sample data (`data.ts`). Data plans per network come from the four "Popular Data Plans"
  only, so the Data tab lists one plan per network.
- "View all" (networks, plans, transactions) and "Complete Verification" are buttons with TODO comments, as on the crypto and
  dashboard pages. No target screens exist.
- Naira sign: same open question as the referrals handoff (Sora `latin-ext` in `src/app/layout.tsx`).

## Differences from Figma
- Typos fixed: "Complete Verfication", "major neteworks", "Your transaction are protected" (now "transactions"), the double
  spaces in "1GB -  7 Days", "2GB -  30 Days", "5GB -  30Days", "10GB -30Days" (now "n GB - n Days") and "Data  History".
- The second tile in "Your Usage" says "Airtime Balance" over "2.5 GB". Built as "Data Balance".
- The third quick action is named "Buy Crypto" but has a history icon and "View all purchases". Built as "Airtime History",
  the counterpart of "Data History". Confirm.
- The phone placeholder `806184028447` has 12 digits, a Nigerian number has 10. Built as `8061840284`.
- "2.5 GB/5GB" exists twice at the same position in the frame. Built once.
- The three tick items under "Secured & Verified" ("Identify verification", "Secure transactions", "Full Platform access") sit
  below the card's bottom edge (top 147 in a 131px card), so they are clipped. Not built.
- "Your Usage" and "Quick Actions" are 420px wide in the frame, the cards under them 433px. Here all four fill the 433px column.
- The purchase panel's radius is 18px in the frame, 16px here (the shared `card`; `tailwind-merge` does not know `rounded-card`).
- Table text is 6.7px in the frame. Built at 10px (amounts 12px) per `CONVENTIONS.md`, row height 36px as designed, header 24px instead of 19px.
- Glo's badge colour is `brand` (the frame has #2f2fe4 behind a full-circle logo).
- Spacing in the left column follows the frame: hero to panel 16, panel to cards 14, cards to tabs 6.
- Chrome draws 0.5px borders as 1px at 1x density, as on the other pages.
- Invented (not in Figma): the whole Data tab (plan select, Data Plan label), the three sample data transactions and the
  second tab's content, hover colours, selected state of the quick-amount chips, the chevrons on the selects,
  validation messages and the ₦50 minimum, the "payment step is not built yet" toast, the read-only amount field until
  "Custom Amount" is clicked.

## Confirm with the designer
- Is the Data tab a different form (plan list, validity), and what does the data transactions tab look like?
- What does Continue lead to: a review step, a PIN prompt, a modal?
- Minimum and maximum airtime amount, and whether the amount field is meant to be a dropdown ("Select Amount") or a free field.
- Should the usage bar and "Last top-up" come from the wallet or from the network provider?
