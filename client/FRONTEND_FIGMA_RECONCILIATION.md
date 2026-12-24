# Wallecta Web Frontend: Figma Reconciliation and Handoff Notes

**For:** the frontend developer and any AI coding agent working in `client/`.
**Read with:** `Wallecta_Web_Frontend_PRD.docx` (PRD-FE-002 v1.1) and `RTK_QUERY_INTEGRATION_GUIDE.md`.
**Checked against:** `Raymond-engr/Wallecta`, branch `main`, commit `6827b1c` (10 Dec 2026).

## 0. Why this file exists

The frontend PRD says what the app must do. It does not say what is already built, what the Figma file is missing, or what the backend will refuse to do. That information sits in two documents you do not have: a backlog and research document (which holds the Figma Reconciliation Worksheet, "Draft Item 2") and the Backend PRD. This file carries every part of them that changes your work, so you should not need either.

If something here conflicts with `client/CONVENTIONS.md`, the conventions file wins for code style and this file wins for product and backend rules. Section 4 lists the places where the PRD and the repo already disagree.

## 1. Read order

1. `Wallecta_Web_Frontend_PRD.docx`
2. This file
3. `RTK_QUERY_INTEGRATION_GUIDE.md`
4. In the repo: `client/CONVENTIONS.md`, `CONTINUE.md`, `client/AGENTS.md`, and the page notes in `docs/handoff/`

`client/AGENTS.md` warns that this Next.js version has breaking changes. Read the matching guide in `node_modules/next/dist/docs/` before writing routing, caching, metadata or request-guard code.

## 2. Reconciliation worksheet

The first three columns are the planning worksheet. The fourth is what the repo contains today. Status words: **Built** means a page exists from Figma with sample data and nothing wired to an API. **Partial** means some of the module exists. **Missing** means nothing exists.

| Module / route | In Figma? (planning) | What the repo has today | Action |
|---|---|---|---|
| Public landing page and footer | Yes (verify calculators) | **Built** at `/`: hero, services, how it works, figures, testimonials, call to action, footer, light and dark. A "Sell Gift Card" quote panel exists (`landing/gift-card-quote-form.tsx`) with a hard-coded brand list and no live rate. There is no crypto converter and no flight search. The footer has Product, Company, Support and Legal columns only. It has no Popular Services link grid, no CAC line, no regulatory disclaimer, no refund policy link and no delete-account link. | Keep the Figma layout. Wire the quote panel to the public rates endpoint. Add the crypto converter tab (main mode only) and a quick flight route widget. Add the Popular Services matrix, a `RC: XXXXXXX` placeholder, the disclaimer and the missing legal links to the footer. Ask the designer for frames for the two new widgets. If none exist, build them from the quote panel's tokens. |
| Auth (login, register, OTP, PIN) | Yes | **Partial.** `/login` and `/signup` are built with axios and Zod. Login is email/password only; the Terms & Privacy checkbox is on `/signup` only and is required. Missing: email OTP verification, forgot password and reset password (the login form already links to `/forgot-password`), and set transaction PIN. | Wire to RTK Query (see the RTK guide). Build the four missing screens inside `AuthShell`. Fix the signup field gap in section 5, question 1. The step-by-step scope is in `client/docs/handoff/auth-revamp-prompt.md`. |
| Customer dashboard and wallet | Yes | **Built** at `/dashboard` and `/wallet` with hard-coded data. The sidebar scrolls with the page. The wallet page has no deposit or withdraw form, no virtual account card, no @tag transfer, no PIN modal, no bank account name resolve and no Socket.io. | Keep the Figma design. Make the sidebar fixed (section 4). Add the missing wallet pieces from section 3.4. Wire the live balance over Socket.io. |
| VTU, bills, gift cards, eSIMs, flights | Partial / verify | **Partial.** `/airtime` is built with a purchase form for airtime and data (network, phone number, amount; not wired). `/gift-cards` is built with rates, brand tiles and a trades table, but has no buy form and no sell form. Nothing exists for electricity, cable TV, betting, exam pins, international airtime, eSIMs or flights. | Preserve the built screens. Generate the missing forms from existing tokens: electricity and cable with meter or smartcard name lookup, betting, exam pins, international airtime, gift card buy and sell forms (section 3.1), the eSIM flow with QR modal, and the five-step flight flow with passenger biodata. |
| Web-only crypto buy and sell | Yes | **Built** at `/crypto`, but as a portfolio and markets screen (portfolio overview, Convert, Deposit, Withdraw, markets tabs). There is no app-mode guard. Crypto sits in the main sidebar and the landing footer. | **Decision needed before wiring.** See section 5, question 3. Add the `NEXT_PUBLIC_APP_MODE` guard whatever the answer is. |
| KYC tiers (0 / 1 / 2) | No | **Missing.** The dashboard has a KYC banner and the header says "Verified Account". No `/kyc` page. | Generate `/kyc` and an upgrade modal in the Figma tokens. Rules in section 3.2. |
| USD / NGN virtual cards | No | **Missing.** | Generate the card viewer, fund sheet, freeze toggle and PIN reveal modal. Rules in section 3.6. |
| Custom 404 page | No | **Built.** `app/not-found.tsx` + `components/not-found/` with Wallecta branding and quick links, inheriting the landing tokens. | Keep as designed; refresh copy if the brand voice changes. |
| RBAC admin dashboard (`/admin`) | No | **Missing.** | Generate the admin shell with its own fixed sidebar. Rules in section 3.8. |

### Pages in the repo that the worksheet does not list

| Page | Repo status | Backend reality | What to do |
|---|---|---|---|
| `/referrals` | Built. Copy previously said "Get up to 100% Commission per successful referral" and promised a "welcome bonus on signup". **This row was out of date:** it also said there is no signup bonus. | The referrer earns 0.5% of the platform margin on a referred user's completed bill, eSIM, gift card or flight transaction. It goes to a bonus balance that can pay for airtime, data, electricity and cable, and cannot be withdrawn to a bank. Product has decided to keep a **₦200 welcome bonus for now** (override; constant `REFERRAL_SIGNUP_BONUS_NGN`). | Copy corrected in `client/src/components/referrals/*` and `client/src/components/airtime/refer-earn.tsx`. When product drops the signup bonus, remove the constant and its two copy uses, then restore the "no signup bonus" wording here. |
| `/transactions` | Built. Status badges: Completed, Processing, Failed. | Statuses are PENDING, PROCESSING, SUCCESS, FAILED, REFUNDED. Categories are DEPOSIT, WITHDRAWAL, P2P, BILLS, GIFTCARD, ESIM, FLIGHT, CARD, CRYPTO. | Map SUCCESS to Completed, PENDING and PROCESSING to Processing. Add a Refunded badge. Add category filters. |
| `/support` | Built. | No backend module. | Static revamp done: five cards (Live Chat, Email, WhatsApp, Call, Help Center), real FAQ answers, and a WhatsApp fallback for Live Chat. Confirm the email, phone and WhatsApp number before launch; see `client/docs/handoff/support.md`. |
| `/profile` | Built. | Profile fields come from the user object. | Wire after auth. |
| `/settings` | Built with sections Account, Security, Notifications, Appearance, Language, Privacy and Delete Account. Help & Support is a direct link to `/support`. | The PRD needs Transaction PIN, Saved Beneficiaries and Delete Account here. | Add the remaining sections. Delete Account is mandatory (section 3.4). Keep Help & Support as one screen at `/support`; `/settings?section=help` redirects there. |

## 3. Rules from the planning documents that change the UI

### 3.1 Phase 1 gift cards: e-codes only

Phase 1 sells and buys digital e-codes through an automated flow. Physical gift cards (photo upload, OCR reading, a manual review queue, a five-minute Telegram escalation) are deferred.

- Do not build photo upload or any "physical card" option.
- The database already allows `cardType` of `ECODE` or `PHYSICAL` and an `imageUrls` list, so turning it on later needs no schema change.
- The route `/admin/gift-cards/manual-queue` is reserved for later. Do not create it now.
- Selling asks for brand, country, amount in USD, the card code, and a payout destination. The destination is a radio group with **Platform NGN Wallet** selected by default and **Direct Bank Payout** as the second choice (needs a bank and a 10-digit account number).
- Buying shows the brand grid, a USD denomination selector and an instant NGN total. The receipt reveals the decrypted code and PIN.

### 3.2 KYC tiers and limits

| Tier | How a user gets it | What it unlocks |
|---|---|---|
| 0 | Verified email and phone | Browse live rates. Fund up to NGN 50,000 with Paystack Checkout. Buy airtime and data. |
| 1 | NIN or BVN matched against first name, last name and date of birth | A permanent virtual bank account (if its flag is on). All bills, eSIMs, gift cards, flights. P2P up to NGN 500,000 per day. |
| 2 | Government ID document plus a selfie liveness check | Virtual cards. Web-only crypto buy and sell. NGN 5,000,000 per day for transactions and withdrawals. |

When an action needs a higher tier the API replies `403 KYC_TIER_REQUIRED`. Open the KYC upgrade modal and, after success, let the user retry. Do not hide the whole module for Tier 0 users. Show it, then gate the action.

### 3.3 CAC feature flags

Four modules cannot go live until the company's CAC documents are approved by the vendors. The backend switches each one with an environment flag. The UI must work with every flag off.

| Flag | What it controls | What the UI does when it is off |
|---|---|---|
| `FEATURE_DEDICATED_VIRTUAL_ACCOUNTS` | Permanent virtual account number | Hide the account number card. Wallet funding uses Paystack Checkout (bank transfer, card, USSD) only. |
| `FEATURE_AUTO_BANK_PAYOUTS` | Instant bank withdrawals | A withdrawal ends in status `PENDING_MANUAL_PAYOUT`. Say "pending approval", not "sent". The same happens above the auto-payout limit (default NGN 200,000) even when the flag is on. |
| `FEATURE_VIRTUAL_CARDS` | Virtual cards | `/cards/*` replies `503 FEATURE_DISABLED`. Hide the nav item and redirect the route to not-found. |
| `FEATURE_CRYPTO_RAMP` | Crypto buy and sell | Crypto endpoints reply 403 or 503. Hide the nav item, the calculator tab, the footer links and the sitemap entries. |

How the frontend learns the flags is not settled yet. The PRD puts `featureFlags` in the auth slice. Until the auth contract is published, treat a `503 FEATURE_DISABLED` reply as "this module is off" and hide it. Question 11 in section 5 tracks this.

### 3.4 Wallet, money and security rules

- **Currency:** one NGN wallet. Show crypto amounts with their ticker, never with a currency symbol. Use tabular numerals for every figure.
- **Funding fees:** Paystack Checkout costs 1.5% capped at NGN 2,000. Transfers to the virtual account cost a flat NGN 50. The fee is taken from the credit, so the wallet receives the net amount. Show the net.
- **Withdrawals:** the bank account name is resolved from the 10-digit account number before the button enables. A flat NGN 50 fee is added to the debit. Withdrawals above NGN 50,000 also need an email OTP.
- **P2P:** free and instant by `@username` or email. Look up the recipient first and show their name. Confirm with the PIN.
- **Transaction PIN:** 4 digits, set right after email verification. Every debit needs it. Five wrong tries lock PIN actions for 30 minutes. A wrong try returns `INVALID_PIN` with `remainingAttempts`. Show the count. On `PIN_LOCKED` disable the PIN modal and say when it unlocks.
- **Email OTP:** also required for crypto sell payouts and for sign-ins from a device the backend does not recognise. Build one reusable OTP modal.
- **Bonus balance:** spend-only. It can pay airtime, data, electricity and cable. It cannot be withdrawn.
- **Beneficiaries:** saved phone numbers, meter numbers, smartcards, bank accounts and `@tags`. Each bills form has a "Select from Saved Beneficiaries" dropdown.
- **Delete account:** Settings, then Delete Account. Needs the PIN and the word `DELETE` typed in. It fails with `ACTIVE_BALANCE_EXISTS` if the wallet balance or locked balance is above zero, so show the balance and tell the user to withdraw first.
- **Standalone `/delete-account` page:** public, for the Google Play listing. Question 10 in section 5 covers what it needs from the backend.

### 3.5 Crypto (main site only)

The backend never holds crypto for users.

- **Assets and networks:** USDT on TRC-20, BEP-20 and Solana. USDC on BEP-20 and Polygon. BTC. SOL.
- **Buy:** the user picks an asset, a network, an NGN amount and pastes an external wallet address. Check the address format on the client for the chosen network (the backend checks again). They confirm with the PIN. The wallet is debited and the coins go straight to that address. A transaction hash arrives later.
- **Sell:** two steps. First a quote that locks the rate for **20 minutes**. Show a countdown. Then a confirm step that returns a one-time deposit address and a QR code. When the chain confirms, the user is paid into the NGN wallet or straight to a chosen bank account.
- **Never show:** crypto balances, a portfolio value, Convert, or a crypto deposit address that belongs to the user.
- **Companion mode:** on `app.wallecta.com` crypto is absent from the UI, the sitemap and the footer. The API replies `403 SURFACE_RESTRICTED` if the route is called anyway.

### 3.6 Virtual cards

- Needs Tier 2 and the flag.
- Issue a card: a one-time fee (for example $2.50 charged in NGN) plus initial funding.
- Fund: NGN wallet to USD card balance at an admin-set rate. Show the rate before confirming.
- Freeze and unfreeze. A card freezes itself after **3 declined payments** caused by low balance. Show that reason on the card.
- Reveal full card number and CVV: PIN required, every time.
- 3DS one-time codes arrive over Socket.io and by email. Show them in a modal the moment they arrive.
- The card spend ledger is a live list.

### 3.7 eSIMs and flights

- **eSIM purchase reply** contains: ICCID, LPA string, SM-DP+ address, activation code, QR code URL and an Apple one-tap install URL. Show the QR, a copy button for the LPA and SM-DP+ strings, and the one-tap install button for iOS 17.4 and later. Before purchase, the user must tick a compatibility checklist (unlocked phone, eSIM supported). Top-up is a separate action on an existing order.
- **Flights:** search (one-way or round trip), then a fare re-check that locks the live price, then booking. International routes collect passenger biodata and passport details. Show the `totalNgn` the API returns. Do not add markup on the client. Date changes and refunds are a support ticket (`modification-request`), because non-refundable fares are not refunded automatically. The ticket downloads as a branded PDF.

### 3.8 Admin dashboard

Roles and what they may do:

| Role | Permitted work |
|---|---|
| `SUPER_ADMIN` | Everything: feature flags, staff roles, global FX and markup, audit logs. |
| `FINANCE_OPS` | Approve or reject manual withdrawals, change gift card and crypto rates, post wallet credit or debit adjustments (reason required, audited), retry failed provider orders. |
| `KYC_SUPPORT` | Review Tier 2 KYC, handle flight modification and refund tickets, unsuspend users, read-only transaction receipts. |

Menu visibility below is derived from that table. Confirm it with Raymond before you hard-code it.

| Admin page | SUPER_ADMIN | FINANCE_OPS | KYC_SUPPORT |
|---|---|---|---|
| Overview and provider balances | yes | yes | yes |
| Rates and spreads | yes | yes | no |
| KYC queue | yes | no | yes |
| Payouts | yes | yes | no |
| Transactions (read-only for KYC_SUPPORT) | yes | yes | read only |
| Users (credit and debit adjustments: FINANCE_OPS and SUPER_ADMIN only) | yes | yes | unsuspend only |

Hide what a role cannot use. The backend enforces the same rules and replies 403.

### 3.9 Sister platforms: what must never appear here

Social media marketing boosts, digital assets and social account logs are excluded from `wallecta.com` and `app.wallecta.com` to protect the app store listings. They will live on separate domains with separate databases.

- No copy, pages, SEO routes, footer links or sitemap entries about followers, likes, boosting, social logs or accounts for sale.
- No links from `app.wallecta.com` to any other Wallecta-owned domain.
- The BovaSMM-style footer idea is about the **layout** of a keyword link grid only. Use it for Wallecta's own services.

### 3.10 Who powers what (for testing and for copy)

| Screen | Provider |
|---|---|
| Wallet funding, virtual accounts, bank transfers, account name lookup | Paystack |
| KYC | Prembly or Dojah |
| Airtime, data, electricity, cable, betting, exam pins, gift card buy and sell | VTU.ng |
| International airtime | Reloadly |
| Travel eSIMs | Fleexa |
| Flights | Tiqwa (sandbox credentials are available now) |
| Virtual cards | Maplerad |
| Crypto | Yellow Card |

Do not put vendor names in customer-facing copy unless Raymond asks for it.

## 4. Where the repo and the PRD disagree

| Topic | PRD says | Repo has | Do this |
|---|---|---|---|
| Data layer | Redux Toolkit and RTK Query | axios in `src/services/` | Migrate per the RTK guide. Remove `src/services/api.ts` and `auth.ts` once nothing imports them. |
| Forms | React Hook Form with Zod | Plain React state with Zod. `CONVENTIONS.md` section 6 says "No form libraries" and "Do not add a dependency without agreeing first". | **Raymond to decide** (question 7). Until he does, follow the repo. Keep Zod schemas 1:1 with the backend either way. |
| Theme | `next-themes`, class strategy | A small custom theme (`lib/theme.ts`, class on `<html>`, storage key `wallecta-theme`, init script in `<head>`) | Keep the custom one. It already produces the same `dark` class. **The real gap:** the app and auth pages have no dark frames. The PRD wants a toggle in the dashboard header, so ask the designer for dark frames (question 8). |
| Sidebar | Fixed: `lg:fixed lg:inset-y-0 lg:left-0 lg:w-64 lg:overflow-y-auto`, content `lg:pl-64` | A CSS grid with a 264px column, so the sidebar scrolls away with the page (`components/app/app-shell.tsx`) | Make it fixed. Use 264px (`lg:w-[264px]`, `lg:pl-[264px]`) to match Figma, not `w-64` (256px). Same for the admin shell. |
| Route paths | `/dashboard/wallet`, `/dashboard/bills`, `/dashboard/gift-cards` and so on | Flat paths in `(app)`: `/wallet`, `/gift-cards`, `/airtime`, `/crypto`. `CONVENTIONS.md` says "Use these exact paths." | Keep the repo paths. New modules follow the same flat style: `/bills`, `/esim`, `/flights`, `/cards`, `/kyc`. Confirm the `/bills` split in question 9. |
| Next.js | 15 or later | 16.5 | Fine. Next 16 renamed the middleware file convention (to `proxy`). Confirm in `node_modules/next/dist/docs/` before writing route guards. |
| Crypto gating | `NEXT_PUBLIC_APP_MODE` | Nothing | Add `src/lib/app-mode.ts` exporting `isCompanion`. Use it in the sidebar, footer, calculators, `sitemap.ts` and the route guard. |
| Token storage | Short-lived access token, HttpOnly refresh cookie | Not built | Do **not** copy the Dandelionz habit of keeping the refresh token in `localStorage`. See the RTK guide. |
| SEO | A centralised helper and JSON-LD | Root layout has a title template and a description. No `metadataBase`, no Open Graph, no robots, no sitemap. | Follow PRD section 5 (v1.1). |
| Design review | Avoid generic AI layouts | Not enforced | Install Impeccable (section 7). |

## 5. Questions that block integration

Please get an answer from Raymond or the designer before wiring each item.

1. **Signup fields.** The backend registration needs first name, last name, `username` (the `@tag`, 3 to 20 lowercase letters and digits), `phone` (+234...), email, password and an optional referral code. The Figma signup has one "name" field, email, password and confirm. The designer must add username, phone and referral code, and split or parse the name. Until then the signup call will fail validation.
2. **Login "Name" field.** Resolved: removed. Login is email and password only, matching the backend.
3. **Crypto page model.** The built page shows a portfolio, Convert, Deposit and Withdraw. The backend has Buy to an external wallet and Sell to Naira, with no balances held. Does the designer rework the page into the Buy and Sell flows in section 3.5? If not, the portfolio widgets have no data source.
4. **Gift card rates.** The page shows "$1,020.00 per $100" in one place and about NGN 1,500 per dollar in another. The API returns `userRateNgn`, which is NGN per 1 USD. Show rates as "NGN X per $1" and compute the payout from it.
5. **Mixed currencies.** The crypto frame mixes `$`, `₦` and unlabelled amounts. Wallet and fees are NGN. Crypto lines carry a ticker.
6. **Negative deposit.** The dashboard shows "Wallet Deposit" as `-₦50,000.00`. A deposit is a credit. Confirm sign and colour rules with the designer.
7. **Form library.** React Hook Form (PRD) or plain state (repo rule).
8. **Dark mode for app pages.** Designer to supply dark frames, or confirm that app pages stay light.
9. **Bills route.** Keep `/airtime` for airtime and data and add `/bills` for electricity, cable, betting, exam pins and international airtime? Or fold everything into one page with tabs, as the PRD describes?
10. **`/delete-account` for signed-out users.** The delete endpoint needs a valid session and the PIN. If the public page must accept requests from signed-out users, the backend needs a separate request endpoint. Until that is decided, make the page explain the steps and link to Settings after login.
11. **Feature flag source.** Where does the client read the flags? Expected answer: part of the auth or "me" response. It will be settled when the auth contract is published.
12. **Admin menu matrix.** Confirm the table in section 3.8.

## 6. Done checklist for every page

- Matches the Figma frame. Differences are listed in `docs/handoff/<page>.md`.
- Works from 360px wide with no sideways scroll.
- Zod schema for every form, matching the backend field names and limits.
- Realistic Nigerian placeholders (names, banks, NGN amounts, `+234` numbers).
- Tabular numerals on every amount.
- Completed transactions open the branded receipt modal (PNG and PDF download).
- Loading, empty and error states exist. Errors come from the API envelope, not from a guess.
- Hidden correctly when `NEXT_PUBLIC_APP_MODE=companion` (crypto only) or when a feature flag is off.
- `npm run typecheck && npm run lint && npm run build` pass.
- `npx impeccable detect src/` shows no new findings.

## 7. Design quality: Impeccable

Use **Impeccable** (https://impeccable.style, source at https://github.com/pbakaus/impeccable) so generated screens do not look like generic AI templates. It gives your coding agent a design vocabulary, a reviewer, and a rule-based detector for common AI design patterns.

Setup, from `client/`:

```bash
npx impeccable install      # accept the design hook when asked, then reload your coding tool
/impeccable init            # writes PRODUCT.md (audience, purpose, voice)
/impeccable document        # writes DESIGN.md from the tokens already in globals.css
```

Run `document` **before** generating KYC, cards, 404 and admin screens, so the new screens inherit the Figma-derived system.

How to use it here:

- **Figma-built pages are the source of truth.** Use `/impeccable critique <page>` and `/impeccable audit <page>` on them for review only. Do not let a steering command (`bolder`, `quieter`, `layout`) restyle them.
- **Generated screens** (KYC, cards, 404, admin, calculators, flight widget) can use the full set: `shape`, then build, then `critique`, `polish` and `harden`.
- Run `npx impeccable detect src/` before every pull request. If it flags the brand font, record the waiver with `npx impeccable ignores add-value overused-font <Font> --reason "Brand font"`.
- Commit the shared files Impeccable lists as project artifacts (`PRODUCT.md`, `DESIGN.md`, `.impeccable/config.json`). Copy its `.gitignore` block from the repository README.

## 8. Prompt for your coding agent (paste at the start of a session)

```text
You are working in the Wallecta monorepo, in client/. Before writing code, read in this order:
1. Wallecta_Web_Frontend_PRD.docx (PRD-FE-002 v1.1)
2. FRONTEND_FIGMA_RECONCILIATION.md
3. RTK_QUERY_INTEGRATION_GUIDE.md
4. client/CONVENTIONS.md, CONTINUE.md, client/AGENTS.md, and docs/handoff/*.md
Also read the design rules at https://github.com/pbakaus/impeccable (docs at https://impeccable.style/docs) and follow them so the UI avoids generic AI design patterns.

Rules:
- Figma-built pages are the visual source of truth. Do not restyle them. New screens (KYC, virtual cards, 404, admin, calculators, flight widget) inherit the same tokens, radii, buttons and card styles. Run /impeccable document first, then /impeccable critique and /impeccable polish on each new screen.
- Follow the status table in section 2 of FRONTEND_FIGMA_RECONCILIATION.md. Do not rebuild pages marked Built.
- Do not guess backend request or response shapes. Use the types in RTK_QUERY_INTEGRATION_GUIDE.md and any contract file Raymond adds to the repo. If a shape is missing, stub it in one place and note it in FRONTEND_PROGRESS.md.
- Respect NEXT_PUBLIC_APP_MODE and the feature flag rules in section 3.3.
- Questions in section 5 are open. Do not choose an answer for them. List the ones your task touches in your reply.
- Before finishing: npm run typecheck && npm run lint && npm run build && npx impeccable detect src/.
- Update FRONTEND_PROGRESS.md (create it at the repo root if missing; the PRD requires it) and keep adding docs/handoff/<page>.md for every page. End the session with a commit message.
```
