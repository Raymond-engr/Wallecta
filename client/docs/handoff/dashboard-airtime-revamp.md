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
- **Tokens (`src/app/globals.css`):** Added `--color-success-strong: #096835` for WCAG AA green text. Functional labels `>= 11px`, body/meta text `>= 12px`, `font-amount tabular-nums` for amounts/rates. No em dashes (`—`) in UI copy.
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
