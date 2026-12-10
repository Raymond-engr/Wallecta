# Handoff: Transactions page (`/transactions`)

Source: Figma file `QOO2CoD2JYMiHX3jEChfoX`, node `76:2458`. Read `CONTINUE.md` and `client/CONVENTIONS.md` first.
Uses the shared `(app)` shell: the sidebar, search bar and avatar in the frame are `AppShell`; the "Transactions" nav
item (`/transactions`) lights up by itself.

## Done
- Page `src/app/(app)/transactions/page.tsx` and 13 files in `client/src/components/transactions/`:
  `transactions-header`, `transaction-stats`, `transactions-browser` (client; owns filter and page state),
  `transaction-filters` (client), `transactions-list` (client), `pagination`, `transaction-insights` (panel),
  `volume-chart`, `transaction-breakdown`, `security-reminder`, plus `data.ts`, `filters.ts`, `styles.ts`.
- Left column 664 wide, right panel 420, 23px gap, from `xl`; one column below. Stat cards are 4 across from 620px of
  container width, 2 across below. The table scrolls sideways inside its card (`min-w-[634px]`).
- Working interactions on the sample rows: search (ID, description, category), Type select and the category tabs (they
  are the same filter), Status, Amount, "All" button, empty state, footer range and pagination chips.
- Shared files touched (tell the other developer): `globals.css` (five `chart-*` colour tokens),
  `components/app/status-badge.tsx` (added `Pending`, the design's label; same colours as `Processing`).
- Checked: `npm run typecheck`, `npm run lint`, and `next build` (with the Google Fonts mock from `CONTINUE.md`
  section 5, step 7); `/transactions` prerenders and the server HTML has the rows, tabs, chart and promo.

## Remaining
- **Run `./fetch-transactions-assets.sh`** from the repo root. Until then the Total Volume wave and the grey Type dots are
  broken images (`public/images/transactions/insights-wave.svg`, `type-dot.svg`; rows are in `client/public/images/ASSETS.md`).
- **Not checked in a browser.** The sandbox had no headless browser, so nothing was compared pixel by pixel against Figma.
  Positions come from the Figma numbers (card 664x486 = 14 + 48 + 7 x 56 + 18 + 14, chart plot 372x204, donut 160px).
  Things most likely to need a nudge: the text position inside the 84x48 select fields (padding `pt-[17px] pb-[7px]`),
  the tooltip arrow and dot on the wave, and the wave image offset (`left-[-9px] top-[32px]`, 313x142 assumed from
  the 311x140 vector plus its 2px stroke; check the real SVG's width and height after downloading it).
- Rows, counts, chart numbers and the breakdown are sample data (comments in the files). Replace with API data and add
  `src/services/transactions.ts`. The date range select is stored in state but does not filter, because the sample rows
  are all from Aug 27 to 28.
- The row "View" and "more" buttons, the "Enable 2FA" button and the Insights period select do nothing yet.
- The blue 56px circle beside "Stay safe, Stay Secure" is an empty circle in the design (no icon). Rendered as is.
- Naira sign: see the note in `docs/handoff/referrals-page.md` (Sora `latin-ext`).

## Differences from Figma
- Typos fixed: "all  your" (double space), "Track you activity" (now "Track your activity"), "Last 30days" (now "Last 30
  days"), "Bitcoin  Purchase" and "vs. last  30 Days" / "vs. previous  30 Days" (double spaces).
- The category strip says "Withdrawal" and the table says "Withdrawals"; both use "Withdrawals" now (one `Category` list).
  The donut legend keeps the design's "Withdrawal".
- Lucide icons for coins, tick, history, cancel, invoice (`FileText`), search, more-vertical and the arrows. Grid lines,
  the tooltip (pill, arrow, dot) and the donut are CSS and SVG built in code. The donut is drawn from `breakdown` with
  a 1.5px gap between segments, not from the design's 14 hand-placed vectors. Segments run clockwise from 12 o'clock in
  the design's order: Gift Card, then the legend backwards (Others, Withdrawal, Deposits, Data, Airtime, Crypto).
- The five horizontal grid lines start at x 56, 54, 52, 50, 48 in Figma; all start at 56 here.
- Failed uses the shared `StatusBadge` (`danger`, `#f24822`); the design's Failed badge and the red stat icon use
  `#dc3412` (Figma variable `bg-danger-pressed`).
- The strip item text is 9px (Figma 8.81px); the View pill text is 8px (Figma 7.39px; CONVENTIONS says not below 8px).
- "Stay safe, Stay Secure" is one 80%-opacity layer in Figma, with the circle and button outside it. Here the box, text and
  shield are at 80% and the circle and button are not; the text sits above the shield (Figma has the shield above the text).
- The design clips the shield at the right and bottom of the card; kept (`right-[-15.5px]`, card is `overflow-hidden`).
- Invented (not in Figma): hover states, the selected look of a category tab (filled dot, semibold label), the unselected look of
  the "All" button, the empty-state copy, the amount ranges ("Under ₦10,000", "₦10,000 to ₦100,000", "Over ₦100,000") and the
  date range options (7, 30, 90 days).
- Amounts use `Intl.NumberFormat("en-NG")` and show as `₦50,000.00` like the design.
- The design lists 7 rows but says "Showing 1-8 of 2,052" and has 257 pages (257 x 8 = 2,056). The frame also has a
  stray eighth row below the card (`76:2901`, a copy of row 1); it is not built. The footer text is computed from the
  page size 8, so it reads "1-8" with 7 sample rows, as in the design.

## Confirm with the designer
- **All four stat cards say "Total Volume" and "₦2,450,320.00" (+12.5%, "vs. last 30 Days").** The icons suggest total,
  successful, pending and failed. Copied as designed; edit the `stats` array in `transaction-stats.tsx`.
- The Total Volume chart amount is `$2,450,320.00` with a dollar sign; everything else is naira.
- Is the failed card's +12.5% in green right? Failed going up reads as good news.
- The empty circles (Type column, category strip, promo) look like icon placeholders. Which icons?
- The 8-row page size versus the 7 rows drawn.
- Selects have no chevron in the design. Native selects are used, so they work, but nothing says "dropdown".
- Which date and amount ranges should the selects offer?
- The percentages in the breakdown add up to 99%.
