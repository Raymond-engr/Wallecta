# Decisions

Status as of 2026-12-15. "Owner" is Raymond (RAYWEB), the backend developer. A decision here
overrides `ARCHITECTURE.md`, `CONTRACTS.md` and the PRD where they disagree.

## Decided by the owner

| # | Decision | Detail |
|---|---|---|
| D-01 | **Money funded by card is spend-only.** | Card funding goes to the `RESTRICTED` bucket: usable for bills, airtime, data, eSIMs and flights. Not for withdrawal, P2P, crypto, buying gift cards or funding virtual cards. Bank transfer, USSD and dedicated virtual account funding go to `AVAILABLE`. The owner built the same two-bucket idea in the Dandelionz Django wallet (`spendable` and `withdrawable`). |
| D-10 | Signup collects first name, last name, username, phone, email, password and an optional referral code. Login is email and password. The frontend dev changes the form. | Replaces the single "name" field. |
| D-11 | Tier 0 funding limit is **NGN 50,000 per day**. Tier 0 can fund and buy airtime and data. | The first discovery answer said "browse only"; the PRD and this answer win. Limits live in `SystemSetting` (`kyc.dailyLimitsNgn`). |
| D-13 | Referral commission is **20% of the margin** (`referral.bonusRateOfMargin = 0.20`). Margin below zero counts as zero. Users are never shown "% of margin": market it as "Earn up to 20% commission on every friend's transaction". | Value is a setting, not code. |
| D-14 | KYC data: keep the vendor's verification result and reference in Postgres (full metadata JSON, `providerRef`). Raw files (ID photos, selfies, utility bills) go to **the VPS disk**, behind a `StorageProvider` interface, encrypted before writing. | Rules and reminders are in `DEPLOYMENT.md`. R2 or S3 can replace the adapter later. |
| D-16 | The seeded `admin` account stays, but registration reserves names (admin, support, wallecta, help, root, staff, system, security, billing, team, official) and `GET /users/lookup` never returns a non-`USER` role. | Stops tag impersonation in P2P. |
| D-17 | **Idempotency, option B.** The server does not store `5xx` responses. A request retried after an error or a crash runs again, and is safe because the `Transaction` row carries the client's key. | Details in `ARCHITECTURE.md` sections 7 and 8. |
| D-18 | Database constraints: lowercase email and username, `amount > 0` on ledger entries, and an append-only trigger on `ledger_entries`. | In `prisma/sql/constraints.sql`. |
| D-19 | `CryptoTrade.transactionId` is nullable (unique when set), so a quote exists before any transaction. | |
| D-20 | Account deletion: in the app (signed in, PIN, `DELETE` confirmation) **and** a public request by email link, for the app stores. | `POST /account/deletion-request` and `POST /account/deletion-confirm`. |
| D-21 | A public `GET /api/v1/config` tells the website which products are on, so a logged-out visitor does not see Virtual Cards or Crypto before they are available. | Returns the four flags and public limits. No auth. |
| D-22 | Prisma 7.10.1 exact (`prisma`, `@prisma/client`, `@prisma/adapter-pg`). | A downgrade to 6.12 broke `prisma generate` on 2026-12-14. |
| D-23 | Production is a Linux VPS with Nginx and PM2. Node 24 (the owner runs v24.13.0 on Windows). | Checklist in `DEPLOYMENT.md`. |

## Adopted earlier, no objection raised (the owner can reverse any)

| # | Decision | Why |
|---|---|---|
| D-02 | A vendor timeout or unknown result means `PROCESSING` and a re-query. Never an automatic refund (the PRD said auto-refund). | The vendor may have delivered. |
| D-03 | Review sandbox accounts use fake providers only and cannot transfer to or from normal accounts. | A shared reviewer login must not move real money. |
| D-04 | A finished idempotency key replays the stored response (`Idempotent-Replayed: true`); `409 DUPLICATE_IDEMPOTENCY` only while the first request is still running. | PRD said both. |
| D-05 | Crypto routes allow only `X-App-Surface: web_main` (allowlist). | A missing header must not open them. |
| D-06 | Money in JSON is a decimal string. | No float rounding. |
| D-07 | Handoff and continue files per area, plus one master checklist (`BACKEND_PROGRESS.md`) kept by one integrator. | The PRD asked for one progress file; parallel agents editing it would conflict on every patch. |
| D-08 | Extra tables and fields beyond the PRD (holds, withdrawals, idempotency, audit, settings, support, push tokens, bill orders, `direction`, `needsReview`, `PENDING_MANUAL_PAYOUT`). | The PRD's flows need them. |
| D-09 | Node 24 LTS. | Node 20 is end of life. |

## Open: the owner still has to decide

| # | Question | Default used until answered |
|---|---|---|
| O-01 | Does the **referral bonus stay spend-only**? A suggested guardrail was to let it move into the main wallet at NGN 100. Referral rings are a known cash-out route, so this is **not** implemented. | Bonus stays in the `BONUS` bucket (airtime, data, electricity, cable only), as the PRD says. |
| O-02 | The PRD says "double-entry ledger". What is built is a wallet ledger: each movement is one row per bucket with before and after balances. True double-entry (a matching row in system accounts such as vendor payable, fees and revenue) is more work. | Keep the wallet ledger. Revenue comes from `Transaction.profitSpreadNgn`. Revisit if an accountant asks. |
| O-03 | Q27 asked for a central pricing service with markups per category and per currency pair (USD/NGN, GBP/NGN, EUR/NGN). Nothing builds it yet. | Settings keys `pricing.fx.<PAIR>` and `pricing.markups.<category>` plus a helper `common/utils/pricing.ts`, edited by admin (task `platform-followups`). |
| O-04 | Is the **gift card fee/rate model** per brand only, or also per amount tier? | Per brand, country and card type (`GiftCardRate`), as in the PRD. |

## Launch gates (not code; nothing goes live until each is done)

| # | Gate |
|---|---|
| L-01 | **Legal structure for holding customer balances.** The CBN fined Paystack in 2025 for running a wallet product its licence did not allow. Wallecta has stored balances, P2P and bank withdrawals. The owner is raising it with the client and a Nigerian fintech lawyer; options are a licensed partner's wallet infrastructure, an own licence, or launching without stored balances. The build continues unchanged. |
| L-02 | CAC registration, then Paystack, VTU.ng (business verification for gift cards, KYC Tier 2 for live bills), Fleexa, Tiqwa, Maplerad, Yellow Card, Prembly or Dojah accounts. None exist yet, so everything runs with `PROVIDERS_MODE=fake` until sandbox keys arrive. |
| L-03 | **Sandbox gate:** every vendor flow passes in the vendor's sandbox before production keys are set (see `DEPLOYMENT.md`). |
| L-04 | Crypto ramp: legal check on Nigerian SEC rules before `FEATURE_CRYPTO_RAMP` is turned on. |
| L-05 | VPS: WebSocket Nginx block, Redis `noeviction`, off-server backups, KYC storage rules (`DEPLOYMENT.md`). |
