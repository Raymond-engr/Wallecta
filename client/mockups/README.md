# Service mockups

Static, framework-free HTML mockups for the Wallecta service and wallet screens. Open any file directly in a browser — no build step.

| Screen | File | Assets |
| --- | --- | --- |
| Bills & Utilities hub | `bills.html` | `bills/bills.css`, `bills/app.js`, shared `cable/*.css` |
| TV & Cable | `cable-subscription.html` | `cable/app.js`, `cable/base.css`, `cable/purchase.css`, `cable/cards.css` |
| Betting | `betting.html` | `betting/betting.css`, `betting/app.js`, shared `cable/*.css` |
| Electricity | `electricity.html` | `electricity/electricity.css`, `electricity/app.js`, shared `cable/*.css` |
| Travel eSIMs | `esim.html` | `esim/esim.css`, `esim/app.js`, shared `cable/*.css` |
| Exam Pins | `exam-pins.html` | `exam-pins/exam-pins.css`, `exam-pins/app.js`, shared `cable/*.css` |
| International Airtime | `international-airtime.html` | `international-airtime/international-airtime.css`, `international-airtime/app.js`, shared `cable/*.css` |
| Virtual Cards | `cards.html` | `cards/cards.css`, `cards/app.js`, shared `cable/*.css` |
| Flights | `flights.html` | `flights/flights.css`, `flights/app.js`, shared `cable/*.css` |

All screens use the shared shell (sidebar, mobile nav, wallet, help, toast) from `cable/`.

## Spec sources

- `../docs/handoff/unfinished-routes.md:10-11` — route scope.
- `../FRONTEND_FIGMA_RECONCILIATION.md:31,65,89-92,116-118,158,194` — fields, PIN, beneficiaries, copy.
- `../FRONTEND_FIGMA_RECONCILIATION.md` §3.6 — virtual card funding, freeze, reveal, and 3DS rules.
- `../FRONTEND_FIGMA_RECONCILIATION.md` §3.7 — flight search, fare re-check, passenger, booking, and ticket rules.
- `../docs/handoff/unfinished-routes.md:12` — `/flights` scope.
- `../RTK_QUERY_INTEGRATION_GUIDE.md:153` — flight search and booking endpoints.
- `../RTK_QUERY_INTEGRATION_GUIDE.md:109-115,150` — provider/duration data.
- `../CONVENTIONS.md:128,148-165` — money formatting and interaction rules.
- `../../docs/handoff/support-page.md:25` — 24/7 support availability (retained in help copy).

## Accepted overrides

These deliberately differ from the written spec. Recorded here so they are not "fixed" by mistake.

- **Saved beneficiaries render as chips**, not the dropdown described at `FRONTEND_FIGMA_RECONCILIATION.md:92`. Approved for this mockup set.
- **4-digit transaction PIN** is used in every mockup. The live product remains **6-digit** (`FRONTEND_FIGMA_RECONCILIATION.md:89`). Do not copy the 4-digit input into production without a product decision.
- **Sample data is illustrative:** wallet balance `₦204,678.33`, provider lists, plan prices, meter/account numbers, limits (`Min ₦100` betting, `Min ₦500` electricity; `Max ₦500,000`), durations (`1/3/6/12 months`), eSIM activation values (SM-DP+ `rsp.wallecta.com`, activation codes, ICCIDs), exam prices (WAEC `₦3,500`, NECO/NABTEB `₦1,500`, NBAIS `₦1,200`), international destinations/carriers/FX/amount chips, virtual-card balances, PANs, CVVs, expiry dates, ledger rows, and the `₦1,590 / $1` card rate, plus flight airports, airlines, schedules, fares, and generated booking references. Exam PINs and serials are generated locally. Confirm with backend/provider data before wiring.
- **Static route map (Q9):** `/bills` is the hub. Sidebar/mobile links point to the local mock files. `/airtime` remains the existing airtime/data route; in these mockups the `Airtime & Bills` sidebar label falls back to the hub because no airtime screen is included. Final Next.js route/query wiring is still pending.

## Copy claims removed

Unconfirmed marketing/operational claims were replaced with neutral, verifiable copy:

- Funding/convenience fee statements and zero-fee rows.
- "Save up to 12%" and per-duration savings badges (totals are now straight `price × months`).
- Speed/timing claims such as "Activation in about 30 seconds", "Credit lands in seconds", "Receipt is sent instantly", "Your bill updates within minutes".
- "All major bookmakers" / "All major discos" → "Popular platforms" / "Popular discos".
- Auto-applied bonus-balance wording.

Help subtitles were kept because 24/7 support is documented.

## Edge states (M2)

Implemented across the screens using the shared primitives in `cable/cards.css`:

- **Insufficient wallet funds:** totals above `₦204,678.33` show an inline alert with the shortfall and a Fund wallet action instead of opening the PIN step. Try cable Premium ×12 months, a betting/electricity amount above the balance, an international top-up of `AED 1,000`, or any international flight fare. All exam-pin and eSIM orders currently fit the demo balance.
- **PIN lockout:** `0000` is treated as an incorrect PIN; five wrong attempts lock the keypad for 30 minutes with a live countdown. Other 4-digit PINs pass in the mock.
- **Refunded/retry:** the refunded row in Recent shows a Retry action that restores the previous provider, account, and amount for review. On `bills.html`, Retry opens a confirmation sheet with the refund reason and amount before opening the service.

## eSIM activation (M3)

Implemented per `FRONTEND_FIGMA_RECONCILIATION.md:118`:

- Purchase is gated by a **compatibility checklist** (carrier-unlocked and eSIM-supported); both boxes must be ticked before the review sheet opens.
- The activation sheet shows the QR, LPA, **SM-DP+ address**, **activation code**, and **ICCID**, each with copy actions where useful.
- **One-tap install** is documented as requiring **iOS 17.4 or newer**; the QR and manual details remain the fallback.
- ICCIDs and activation codes are deterministic sample values so they change with the destination and plan.

## Exam Pins and International Airtime

Added to cover the remaining products listed at `../docs/handoff/unfinished-routes.md:10-11`.

- **Exam Pins** (`exam-pins.html`): exam-body tiles (WAEC, NECO, NABTEB, NBAIS), quantity stepper (1–5), wallet summary, PIN confirmation, and a success sheet that reveals each PIN and serial with copy actions. The refunded recent order restores NABTEB ×1 on Retry.
- **International Airtime** (`international-airtime.html`): destination tiles (US, UK, Canada, UAE), dial-code and recipient-number field, carrier selection, destination-currency amount chips plus custom amount, live NGN rate/total, wallet summary, PIN confirmation, and a success toast. The refunded recent order restores the UAE du top-up on Retry.
- Rates and prices are labelled **Sample prices** / **Sample rates** in the UI. All destination, carrier, FX, and exam-price values remain illustrative.

## Bills hub and routing (Q9)

- `bills.html` is the `/bills` hub and links to Electricity, TV & Cable, Betting, Exam Pins, and International Airtime.
- Every mockup's sidebar and mobile catch-all link points at these relative files, with `aria-current="page"` on the active screen. `bills.html` labels its active mobile tab **Bills**; other mockups keep the **More** catch-all. The Flights sidebar item resolves to `flights.html` across the mockup set.
- `bills.html?category=electricity|tv-cable|betting|exam-pins|international-airtime` redirects directly to the chosen service. Short aliases `tv`, `cable`, `exam`, `international`, and `intl` are accepted. Unknown categories leave the hub unchanged.
- Provider query handling is intentionally not implemented in the static hub.

## Virtual Cards (Q10)

Implemented from `FRONTEND_FIGMA_RECONCILIATION.md` §3.6 and `../docs/handoff/unfinished-routes.md:9`:

- USD and NGN card tabs share one viewer with balance, status, last four, currency, funding rate, freeze/unfreeze, and PIN-gated detail reveal.
- The NGN card starts frozen after 3 low-balance declines; the reason stays visible until the card is unfrozen.
- Funding debits the NGN wallet, credits the selected card, and prepends a new ledger row. USD funding uses the displayed `₦1,590 / $1` sample rate; NGN funding is 1:1. Insufficient funds show the shortfall and block the PIN step.
- Wrong PIN `0000` follows the shared 5-attempt/30-minute lockout. Every reveal requires a fresh PIN; closing the sheet clears the PAN and CVV.
- Card number, CVV, expiry, holder, balances, and activity are illustrative. Card issuing and the 3DS one-time-code sheet are intentionally out of scope for this mock.

## Flights

Implemented from `FRONTEND_FIGMA_RECONCILIATION.md` §3.7 and `../docs/handoff/unfinished-routes.md:12`:

- One-way and round-trip search across sample domestic and international airports, with passenger count, cabin, swap, and date validation.
- Selecting a fare opens a live fare re-check, then holds the provider total for 10 minutes. Expiry disables passenger and payment progress.
- Passenger biodata is validated before payment. International routes add passport number, nationality, and passport expiry; expiry must be after departure.
- Payment shows the provider total unchanged, blocks when the NGN wallet is short, and uses the shared PIN/numpad plus 5-attempt/30-minute lockout.
- Confirmed bookings debit the wallet, update 7-day flight spend, show a ticket with a generated booking reference, and download a locally generated PDF. Date changes and refunds route to support as a modification request; fares are labelled non-refundable.
- Airlines, schedules, fares, airports, and booking references are illustrative. No real ticket is issued and no live provider is called.

## Backlog

- Port the static Q9 route map into the Next.js routes and add the live `/bills?category=…&provider=…` query handling.
- Add the virtual-card issuing flow and 3DS one-time-code sheet to the `/cards` route, gated by `FEATURE_VIRTUAL_CARDS` and Tier 2 KYC.
- Wire live flight search, fare lock, booking, and e-ticket endpoints behind `/flights`; keep provider totals unmarked up and route modifications to support.

## Verification

- `node --check` each `app.js`.
- Playwright screenshots/interactions at 360, 390, and 1440 px: no horizontal overflow, no console errors, interactions (verify, PIN, sheets, top-up, PIN reveal, retry) functional.
- Hub checks: visible page title, active mobile **Bills** tab, 44px tap targets, all five service links resolve, `?category=` redirects to the matching service, refund reason/retry confirmation works, and sidebar/mobile links navigate between mockups.
- Cards checks: tabs switch between USD/NGN, funding updates wallet/balance/ledger, insufficient funds blocks, freeze/unfreeze updates the visual and actions, and PIN reveal/copy plus lockout work at 360, 390, 640, 768, 1024, 1200, 1279, and 1440 px.
- Flights checks: one-way/round-trip quotes, fare re-check and hold, passenger validation, domestic/international fields, insufficient-funds blocking, PIN payment, wallet/spend updates, PDF download, and no horizontal overflow at 360, 390, 560, 700, 768, 1024, 1200, 1279, and 1440 px.
- Accessibility pass: `sr-only` headings, `role="alert"` on field/PIN errors, `aria-describedby` wired to hints/errors, `aria-live="polite"` on live summaries, and sheet labels that follow review/PIN/success steps.
