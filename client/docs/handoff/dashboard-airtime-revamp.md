# Handoff Summary: Dashboard & Airtime UI Revamp

**Branch:** `dashboard-ui-revamp`
**Scope completed:** Mobile-first navigation (`AppShell`), `/dashboard`, `/airtime`, and `/settings` Help & Support link.

## 1. Navigation & AppShell (`src/components/app/app-shell.tsx`)
- **Mobile bottom bar (`lg:hidden`):** 5 fixed tabs: `Home` (`/dashboard`), `Airtime` (`/airtime`), `Gift Cards` (`/gift-cards`), `Crypto` (`/crypto`), and `More` (opens a compact 4-column bottom sheet with `Virtual Cards` -> `/cards`, `eSIMs` -> `/esim`, `Flights` -> `/flights`, `Bills` -> `/bills`, `Referrals` -> `/referrals`, `Wallet` -> `/wallet`, `History` -> `/transactions`, `Settings` -> `/settings`).
- **Topbar:** Search bar removed. Left shows compact user pill (`Hi, Vivian · Verified Account ›` -> `/profile`); right shows Notifications bell and Settings gear (`/settings`). Support is hidden from primary nav and surfaced inside `/settings?section=help`.
- **Desktop sidebar (`lg+`):** Fixed (`lg:fixed lg:inset-y-0 lg:left-0 lg:w-[264px]`) with `lg:pl-[264px]` on the shell. Lists `Dashboard`, `Airtime & Bills`, `Gift Cards`, `Crypto`, `Virtual Cards`, `Bills & Utilities`, `Travel eSIMs`, `Flights`, `Referrals`, plus `Settings` and `Profile`.
- See `docs/handoff/unfinished-routes.md` for uncreated routes (`/cards`, `/bills`, `/esim`, `/flights`, `/kyc`, `/delete-account`, `/admin`).

## 2. Dashboard (`src/app/(app)/dashboard/page.tsx`)
- Removed the `Welcome` morning greeting card above the balance card.
- `BalanceCard` (`src/components/wallet/balance-card.tsx`): Removed duplicate `Available Balance` rows and `+12.5% vs. last week`; clicking the money value links to `/wallet`, and `Transaction History ›` links to `/transactions`.
- `KycStatusStrip` (`src/components/dashboard/kyc-status-strip.tsx`): Fixed-height (`h-[42px]`) swapping banner alternating between `Complete Tier 3 KYC` and the latest transaction when `kycComplete` is `false`.
- `QuickActions` (`src/components/dashboard/quick-actions.tsx`): 4-column service grid with `Airtime` and `Data` first (stronger inner icon tint `bg-brand/15`), followed by `Gift Cards`, `Crypto`, `eSIM`, `Flights`, `Refer & Earn`, `Wallet`.
- `ServiceStories` (`src/components/dashboard/service-stories.tsx`): Compact `7/5` + `5/7` irregular bento on both mobile and desktop (`Flights`, `eSIM`, `Cards`, `Gift Cards`) with custom SVG clipart. Sits below `QuickActions` on mobile and below `RecentTransactions` on `xl+`.
- `RecentTransactions` (`src/components/dashboard/recent-transactions.tsx`): Shows the last 3 transactions with `See all ›` linking to `/transactions`.
- `WalletOverview` (`src/components/dashboard/wallet-overview.tsx`): Kept at the bottom (`xl:col-span-2`), full-width chart on mobile and `1.35fr / 1fr` on `md+`.

## 3. Airtime & Data (`src/app/(app)/airtime/page.tsx`)
- Distilled from 9 cards down to `PurchasePanel`, `WalletQuickCard` (with spendable `Bonus Balance` row), and a compact 4-row `RecentPurchases` list.
- `PurchasePanel` (`src/components/airtime/purchase-panel.tsx`): `Airtime | Data` segmented toggle, `Recent Numbers` chips, 4-column network grid, `+234` phone input, 6-tile quick amounts + custom input, and a Data Plan paged carousel (`2×2` on mobile, `3×2` on `md+`, Page 1 = recent plans backfilled to page size, Pages 2+ = price-sorted, active pill `26px`, inactive `22px`).
- Confirm & PIN Bottom Sheet: Review details -> `Proceed` -> 4-digit Transaction PIN (custom touch numpad on mobile, 4 digit inputs on `sm+`).

## 4. Design & Code Standards Established
- **Tokens (`src/app/globals.css`, `src/lib/styles.ts`):** Added `--color-success-strong: #096835` for WCAG AA green text, and standardized `control` (`h-11 rounded-control` = `12px`) alongside `card` in `src/lib/styles.ts` (wrap `<select>` with `appearance-none` + `ChevronDown`). Functional labels `>= 11px`, body/meta text `>= 12px`, `font-amount tabular-nums` for amounts/rates. No em dashes (`—`) in UI copy.
- **Validation & State:** Uses `zod` schemas in `src/lib/validations/`. `@reduxjs/toolkit` and `react-redux` are installed in `package.json`; the next session should configure the Redux store & RTK Query base API per `RTK_QUERY_INTEGRATION_GUIDE.md` and migrate `/dashboard` and `/airtime` onto it before building `/gift-cards`.
- **Verification:** `npm run typecheck && npm run lint && npm run build` and `npx --yes impeccable detect http://localhost:3000/<route>` (0 anti-patterns).

## 5. Redux Toolkit / RTK Query Migration & Gift Cards Revamp (Completed)
- **Store & RTK Query Layer:**
  - Configured `src/store/index.ts`, `src/store/hooks.ts`, `src/store/slices/authSlice.ts`, `src/providers/store-provider.tsx` (wired into `src/app/layout.tsx` with `AuthBootstrap`).
  - Created `src/store/api/baseApi.ts` (single `createApi`, `credentials: "include"`, `X-App-Surface`, `x-transaction-pin` via `src/lib/pin-vault.ts`, single-flight refresh lock, and offline fallback via `src/lib/api-stubs.ts`), plus `authApi.ts`, `publicApi.ts`, `walletApi.ts`, and `servicesApi.ts`.
  - Added `src/types/api/{common,auth,wallet,services}.ts`, `src/lib/{app-mode,api-error,idempotency,pin-vault,token-storage,server-fetch,money}.ts`, and updated `.env.example` / `.env.local` with `NEXT_PUBLIC_APP_MODE` and `NEXT_PUBLIC_SOCKET_URL`.
- **Dashboard & Airtime Migration:**
  - Migrated `BalanceCard`, `KycStatusStrip`, `RecentTransactions`, `WalletOverview`, `WalletQuickCard`, `RecentPurchases`, and `PurchasePanel` to RTK Query hooks (`useGetWalletQuery`, `useGetTransactionsQuery`, `useGetWalletOverviewQuery`, `useGetDataPlansQuery`, `useGetSavedNumbersQuery`, `useGetRecentAirtimePurchasesQuery`, `usePayBillMutation` with `withPin` and `useIdempotencyKey`).
- **Gift Cards Revamp (`src/app/(app)/gift-cards/page.tsx`):**
  - Distilled down to `GiftCardPanel` (`src/components/gift-cards/gift-card-panel.tsx`), `WalletQuickCard` (`showBonus={false}`), and `RecentGiftCardOrders` (`src/components/gift-cards/recent-orders.tsx`); removed redundant hero, shortcuts, region/rate filler cards, wide table, and marketing aside.
  - Built e-code-only Buy & Sell flows (`src/lib/validations/gift-card.ts`), bespoke brand-themed `GiftCardTile` cards (`src/components/gift-cards/brand-logo.tsx`) in a 2-row paged carousel (`3×2` mobile, `4×2` desktop with numbered nav pills), single-row horizontal-scroll `Card Region` pills on mobile, Platform NGN Wallet (default) vs Direct Bank Payout, review + 4-digit PIN bottom sheet with mobile numpad, and decrypted e-code receipt modal.
- **Typography & Selector Refinement:**
  - Switched `(app)` UI font to `DM Sans` (`--font-app-sans` in `src/app/(app)/layout.tsx` & `src/app/globals.css`) while keeping `Sora` on landing/auth and `Space Grotesk` (`font-amount`) for numbers.
  - Updated segmented mode selectors on both `/gift-cards` and `/airtime` to a recessed `bg-surface` track with an elevated `bg-canvas` white pill so `bg-brand` is reserved for the primary CTA.

## 6. Crypto Revamp (`src/app/(app)/crypto/page.tsx`)
- **Companion Mode Guard (`src/lib/app-mode.ts`):** `/crypto` calls `notFound()` when `isCompanion` is `true`, and `AppShell` (`src/components/app/app-shell.tsx`) hides Crypto from both the desktop sidebar and mobile bottom navigation (adjusting the mobile bar to `grid-cols-4` in companion mode).
- **Distilled Non-Custodial Layout:** Removed legacy portfolio, market table, Convert, and promo widgets (`Hero`, `SupportedAssets`, `Markets`, `PortfolioOverview`, `PortfolioSummary`, `QuickActions`, `SecurityKyc`, `TradePromo`, `RecentTransactions`). Kept the two-column desktop layout (`xl:grid-cols-[minmax(0,657fr)_minmax(0,433fr)]`) with `CryptoTradePanel` on the left and `WalletQuickCard` (`showBonus={false}`) + `RecentCryptoOrders` on the right.
- **Buy & 2-Step Sell Flows (`src/components/crypto/crypto-trade-panel.tsx`, `src/lib/validations/crypto.ts`):**
  - Supported assets & networks: **USDT** (`TRC-20`, `BEP-20`, `Solana`), **USDC** (`BEP-20`, `Polygon`), **BTC** (`Bitcoin`), **SOL** (`Solana`).
  - **Buy (`POST /crypto/buy`):** Asset & network selection, NGN amount, external wallet address with per-network Zod validation, and review + 4-digit PIN bottom sheet with mobile custom numpad.
  - **Sell (2 steps):** Step 1 (`POST /crypto/sell/quote`, no `Wallet`/`Transactions` invalidation) locks the live rate for 20 minutes with a live `MM:SS` countdown; Step 2 (`POST /crypto/sell/confirm`) confirms payout destination (**Platform NGN Wallet** default or **Direct Bank Payout**) via PIN and displays a one-time deposit address with an SVG QR code (`src/components/crypto/deposit-qr.tsx`).
- **RTK Query & Stubs:** Added Crypto types in `src/types/api/services.ts`, injected `getCryptoRates`, `getCryptoOrders`, `buyCrypto`, `getCryptoSellQuote`, and `confirmCryptoSell` into `src/store/api/servicesApi.ts` (using `withPin`, `useIdempotencyKey`, `normaliseApiError`), and added offline stubs in `src/lib/api-stubs.ts`.

## 7. Transactions Revamp (`src/app/(app)/transactions/page.tsx`)
- **Distilled Layout & Removed Static Clutter:** Removed `data.ts`, `security-reminder.tsx`, `transaction-insights.tsx`, and `styles.ts`. Adopted the two-column desktop layout (`xl:grid-cols-[minmax(0,657fr)_minmax(0,433fr)]`) with `TransactionsHeader`, `TransactionStats`, and `TransactionsBrowser` on the left, and `VolumeChart` (backed by `useGetWalletOverviewQuery` with `7d`/`30d` toggle) + data-backed `TransactionBreakdown` on the right, collapsing cleanly to single-column on mobile (`360px+`).
- **Backend-Aligned Filters, Statuses & Companion Mode:**
  - Supports all 5 statuses (`PENDING`, `PROCESSING`, `SUCCESS`, `FAILED`, `REFUNDED`) via `mapApiStatus` and `StatusBadge`, and all 9 categories (`DEPOSIT`, `WITHDRAWAL`, `P2P`, `BILLS`, `GIFTCARD`, `ESIM`, `FLIGHT`, `CARD`, `CRYPTO`).
  - Respects `isCompanion` (`src/lib/app-mode.ts`): hides the `CRYPTO` category filter pill, excludes `CRYPTO` transactions from `TransactionBreakdown`, and filters `CRYPTO` out of `/transactions` stub responses in companion mode.
  - Uses single-row horizontal-scroll category pills on mobile, search input, status select, and a Reset action.
- **Responsive Ledger & Page-Button Pagination:** Added `getPagedTransactions` (`useGetPagedTransactionsQuery`) in `src/store/api/walletApi.ts` without infinite-scroll merging so numbered page buttons (`Pagination`) work cleanly. Renders a mobile-first clickable row list (`md:hidden`) and desktop table (`hidden md:block`) with `font-amount tabular-nums`, `formatNaira`, loading skeletons, error retry, and empty states.
- **Transaction Detail & Branded Receipt Modal (`src/components/transactions/transaction-receipt-modal.tsx`):** Clicking any row opens a bottom sheet (mobile) / modal (`sm+`) showing reference (with Copy), category, direction (`Credit` / `Debit`), amount, fee, status badge, timestamp, metadata, plus `Print` and `Download PNG` branded receipt actions.
- **Stubs & Types:** Enriched `TransactionItem` in `src/types/api/wallet.ts` (`reference`, `fee`, `createdAt`, `metadata`) and expanded `stubTransactions` + `/transactions` query filtering/pagination (`page`, `limit`, `category`, `status`, `search`) in `src/lib/api-stubs.ts`.

## 8. Wallet Revamp (`src/app/(app)/wallet/page.tsx`)
- **Distilled Layout & Removed Redundant Clutter:** Removed static `src/components/wallet/sections.tsx` (`Intro`, `WalletActions`, `BankAccounts`, `Overview`, `Security`) and updated dashboard `card` imports to `@/lib/styles`. Adopted the two-column desktop layout (`xl:grid-cols-[minmax(0,657fr)_minmax(0,433fr)]`) with `WalletPanel` on the left and `BalanceCard` (`showBonus`) + compact `WalletTransactions` on the right (`BalanceCard` -> `WalletPanel` -> `WalletTransactions` on mobile).
- **Fund, Withdraw & P2P Flows (`src/components/wallet/wallet-panel.tsx`, `src/lib/validations/wallet.ts`):**
  - **Fund:** Displays the Dedicated Virtual Account card (gated by `FEATURE_DEDICATED_VIRTUAL_ACCOUNTS`) with one-tap copy + flat `₦50` fee note, alongside Paystack Checkout with live `1.5%` (capped at `₦2,000`) fee and net-credit calculation.
  - **Withdraw:** Bank selector + 10-digit NUBAN input with live `resolveBankAccount` lookup, flat `₦50` transfer fee + total debit summary, `> ₦50,000` Email OTP notice, `PENDING_MANUAL_PAYOUT` handling, and 4-digit PIN bottom sheet (`withPin`, `useIdempotencyKey`).
  - **Send P2P:** Free (`₦0` fee) instant transfer by `@username` or email with live `lookupUser` verification and 4-digit PIN bottom sheet.
- **Compact Wallet Activity (`src/components/wallet/transactions.tsx`):** Shows the latest 4 `DEPOSIT` / `WITHDRAWAL` / `P2P` transactions from `useGetPagedTransactionsQuery` with `See all ›` linking to `/transactions` and click-to-inspect `TransactionReceiptModal`.

## 9. Settings Revamp & Profile Consolidation (`/settings`)
- **Consolidated `/profile` into `/settings?section=account`:** Redirected `src/app/(app)/profile/page.tsx` to `/settings?section=account`, removed the `Profile` item from the desktop sidebar in `src/components/app/app-shell.tsx`, and updated the topbar user pill (wired to `authSlice`) and `src/components/dashboard/kyc-status-strip.tsx` to deep-link to `/settings?section=account`.
- **Mobile-First List & Detail Flow (`src/app/(app)/settings/page.tsx`, `src/components/settings/settings-nav.tsx`):** On `< xl`, `/settings` renders the full vertical Settings list with chevron rows; clicking any item navigates to `/settings?section=<id>`, which hides the list and shows a top-left `Settings` back button (`ArrowLeft`) + section title above the subscreen content. Desktop (`xl+`) preserves the persistent two-column sidebar + detail layout.
- **Account & Profile (`src/components/settings/account-information.tsx`, `src/components/settings/quick-actions.tsx`):** Consolidated avatar initials, `@username`, KYC tier badge (`text-success-strong`), Location, Date of Birth, and Verification Details checklist into `AccountInformation` with an inline Edit Profile form (`useUpdateProfileMutation`, Zod `updateProfileSchema`) and wired `QuickActions` including `useLogoutMutation`.
- **Security & PIN, Saved Beneficiaries, Preferences & Delete Account:**
  - `SecurityPanel` (`?section=security`): Set/Update 4-digit Transaction PIN (`withPin`, clears PIN inputs after every attempt) and Change Password (`changePasswordSchema`).
  - `BeneficiariesPanel` (`?section=beneficiaries`): Filterable saved beneficiaries list (`PHONE`, `BANK`, `METER`, `SMARTCARD`, `P2P`) with `Add` and `Delete` wired to RTK Query (`useGetBeneficiariesQuery`, `useAddBeneficiaryMutation`, `useDeleteBeneficiaryMutation`).
  - `PreferencesPanel` (`?section=notifications|appearance|language|privacy`): Interactive toggles and `control` + `ChevronDown` `<select>` wired to `useGetPreferencesQuery` / `useUpdatePreferencesMutation`.
  - `DeleteAccountPanel` (`?section=delete-account`): Requires `DELETE` confirmation string + 4-digit PIN (`withPin`), surfaces wallet balance warning, and handles `ACTIVE_BALANCE_EXISTS`, `INVALID_PIN`, and `PIN_LOCKED`.
  - Preserved `Help & Support` at `?section=help`.
- **RTK Query & Stubs:** Extended `src/types/api/auth.ts`, `src/store/api/baseApi.ts` (stub error support), `src/store/api/authApi.ts`, `src/lib/validations/settings.ts`, and `src/lib/api-stubs.ts`.

## 10. Referrals Revamp (`src/app/(app)/referrals/page.tsx`)

- **Product copy corrected (blocking):** Removed the false "100% commission" and "up to 10%" claims. UI copy now says the referrer earns **0.5% of the margin** on a referred user's completed bill, eSIM, gift card or flight, credited to a **spend-only bonus balance** (airtime, data, electricity, cable; no bank withdrawal). The header is one short line with the detail behind an **info tooltip**. Product override: the "For Your friend" card and step 2 show a **₦200 welcome bonus**, held in `REFERRAL_SIGNUP_BONUS_NGN` (`src/components/referrals/constants.ts`) with a remove-later note. Files: `referral-header.tsx`, `referral-steps.tsx`, `rewards.tsx`, `src/components/airtime/refer-earn.tsx`, and the `/referrals` row in `FRONTEND_FIGMA_RECONCILIATION.md`.
- **Identity & data:** `referral-link.tsx` is now a client component that builds `https://wallecta.com/ref/<code>` from `useGetMeQuery` / `authSlice.user.referralCode` (falls back while loading, Copy disabled). Added `getReferralSummary` to `walletApi.ts` (`GET /referrals`, tag `Referrals`), `src/types/api/referrals.ts`, and a realistic `stubReferralSummary` in `src/lib/api-stubs.ts`.
- **Stats & activity:** `referral-stats.tsx` renders API-backed Total Referrals and Successful Signups; "Total Earned" reads live `bonusBalance` from `useGetWalletQuery` so it matches `/wallet` and `BalanceCard`, with a "Spend-only" pill. Added `referral-activity.tsx`, a compact Recent Referrals list (name, date, status, bonus) from the same stub endpoint. Loading, empty and error states included.
- **Layout & nav:** Preserved the panel order and the `650 / 443` link/steps split from `xl`; both cards share the row height. Stats form a two-column mobile grid with "Total Earned" spanning the full width, then three columns from 840px of panel width. Rewards stay single-column on mobile. Long stat values and card padding were tightened so nothing overflows at 360px. `/referrals` stays as the last desktop sidebar item and as `Refer & Earn` in the mobile bottom bar, with no duplicate route in either surface. `quick-actions.tsx` and `refer-earn.tsx` still resolve to `/referrals`.
- **Docs:** Full `/referrals` handoff in `docs/handoff/referrals.md`.

## 11. Auth Screens: Login & Signup (`/login`, `/signup`)

- **Terms moved (completed):** The Terms & Privacy checkbox was removed from `/login`; `loginSchema` no longer has a `terms` field and the Login button follows the password field. On `/signup`, the checkbox now sits above the Signup button, is required by `signupSchema` (`terms: true`), shows an inline `FieldError`, and focuses when missing. Acceptance stays UI-only and is never posted.
- **Login fields:** The login Name field has been removed. Login collects email and password only, and the schema, error slots and focus order match. The Google and Apple buttons stay side by side at every width: short `Google` / `Apple` labels on mobile, full `Login with …` labels from `sm`.
- **Still pending (separate revamp):** Auth forms still use the axios helpers in `src/services/auth.ts` even though `useLoginMutation` / `useRegisterMutation` exist in `src/store/api/authApi.ts`. Signup does not yet collect the backend `RegisterArgs` fields (`firstName`, `lastName`, `username`, `phone`, `referralCode`). These are captured in `docs/handoff/auth-revamp-prompt.md`.
- **Verification:** 360px, 390px, 768px and 1280px light screenshots reviewed. `npm run typecheck`, `npm run lint`, `npm run build` pass. `impeccable detect` reports 0 anti-patterns on both routes; its only advisories are the shared input placeholders at 1.6:1 contrast (pre-existing, not introduced here).

## 12. Support Revamp (`/support`)

- **FAQ answers:** Replaced all six placeholders in `src/components/support/data.ts` with copy drawn from the product rules (wallet funding, referrals, fees, gift-card delivery, security, rates). Product sign-off is still needed.
- **WhatsApp:** Added as the fifth contact card (`Live Chat`, `Email Us`, `WhatsApp`, `Call Us`, `Help Center`) using `supportWhatsAppLink` (`https://wa.me/<digits>`) for both the detail line and the action. Live Chat still has no provider; its toast now offers an `Open WhatsApp` action.
- **Layout:** Container-query grid with 1 column on mobile, 2 from 560px, 3 from 900px with the last two cards centered, and 5 from 1080px. Cards compact below `sm` (icon and title in one row, 20px padding, full-width actions) and return to the Figma stack at `sm+`. The help card also tightens on mobile.
- **FAQ and readability:** Added `scroll-mt-24` so `Browse FAQs` clears the sticky topbar, a keyboard focus ring on row buttons, `leading-[21px]` body copy, and `text-pretty` on multi-line paragraphs.
- **Consolidation:** `/support` is the single Help & Support screen. The settings list keeps a direct `Help & Support` shortcut to it, `/settings?section=help` redirects to `/support`, the duplicate `SectionPlaceholder` was removed, and Delete Account now links to `/support`.
- **Docs:** Full handoff in `docs/handoff/support.md`; the old `docs/handoff/support-page.md` points to the revamp.
- **Verification:** 360/390/768/1280/1440 screenshots reviewed; FAQ and WhatsApp fallback tested. `npm run typecheck`, `npm run lint`, `npm run build` pass; `impeccable detect /support` reports 0 anti-patterns.
