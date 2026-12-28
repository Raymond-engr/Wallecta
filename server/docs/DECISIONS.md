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
| D-24 | The referral bonus stays **spend-only** (airtime, data, electricity, cable). It never converts to withdrawable money. The UI labels the balance "utilities-only bonus funds". | Referral rings are a cash-out route. |
| D-25 | A central **pricing helper** reads admin-editable settings (`pricing.fx.<PAIR>`, `pricing.markups.<category>`). The rate, spread and markup actually applied are copied onto every quote and transaction when it is created (`pricingSnapshot`). | Later rate edits must not change history. |
| D-26 | Keep the current wallet ledger (before and after balances per bucket); do not move to true double-entry. Every transaction records the charged amount, provider cost, net margin and pricing snapshot at execution time. | Revenue reports come from stored facts, not recomputation. |
| D-27 | **The transaction PIN is 4 digits** (it was 6). One-time email codes stay 6 digits. | Decided by the owner on 2026-12-17. It replaces the 6-digit PIN in the PRD, `PROJECT_CONTEXT.md` and the earlier handoffs. A PIN set under the old rule is refused by the header check, so its owner resets it through PIN recovery (there are no live users yet; reseed any dev or staging database with `SEED_REVIEWER_PIN` of 4 digits). Ten thousand PINs is a small space: the five-tries-then-30-minute lock keeps online guessing slow, but a copy of the database could be guessed offline in seconds, so hashing the PIN with a server-side secret (a pepper) is worth doing before launch. |

## Confirmed by the owner on 2026-12-15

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
| O-04 | Is the **gift card fee/rate model** per brand only, or also per amount tier? | Per brand, country and card type (`GiftCardRate`), as in the PRD. |

## Open: raised by the wave 1 agents (owner decides; the default applies until then)

| # | Question | Recommended default |
|---|---|---|
| Q-01 | **Margin on fees.** Card funding is charged 1.5% capped at 2,000, but Paystack charges 1.5% plus NGN 100 (about NGN 100 short per funding of NGN 2,500 or more). A dedicated-account deposit can cost up to NGN 300 against a NGN 50 fee; a withdrawal of NGN 10,000 or more costs about NGN 75 to 100 against a NGN 50 fee. | Pass the real charge on (set the funding `flatNgn` to 100 and match the other fees to Paystack's), or raise the withdrawal fee. Fees are `SystemSetting`s, no code change. |
| Q-02 | **Daily limit meaning.** Is a tier's daily number a separate cap on deposits and on outflow (as built), outflow only, or a lifetime total? | Keep as built. D-11 stays "NGN 50,000 per day". |
| Q-03 | **Tier 1 to withdraw.** | Keep: KYC before cash-out. |
| Q-04 | **Dedicated accounts may need a BVN** that only `kyc` holds, depending on Paystack's rules for our business category. | Build without it; confirm with Paystack when the account is opened. |
| Q-05 | **Take back a referral bonus when the purchase that earned it is refunded?** | Yes, from the `BONUS` bucket, up to what remains. |
| Q-06 | **Import cycles at call time** (`users`, `wallet`, `notifications`, `receipts` call each other inside functions; a test fails if one moves to load time). `ARCHITECTURE.md` 4.4 forbids cycles. | Accept call-time cycles and amend 4.4. |
| Q-07 | **Payee name check:** must a withdrawal's resolved account name match the KYC name? | Not in phase 1; rely on tier limits and review. Revisit with launch data. |
| Q-08 | **Pricing direction.** Sells pay the customer, so the spread should reduce the rate; buys add it. | Sells `rate x (1 - spread/100)`, buys `rate x (1 + spread/100)`, computed from the snapshot. |
| Q-09 | **Fail closed on pricing in production:** an unset rate blocks the purchase instead of using a placeholder. | Yes. |
| Q-10 | **Password rules.** Only length (8 to 128) today. | Keep length only; add a breached-password check later. |
| Q-11 | **Unverified accounts hold an email forever** (the real owner then gets `CONFLICT`). | A new signup may replace an unverified account older than 24 hours; purge unverified accounts after 7 days. |
| Q-12 | **Wrong passwords** are limited per address, not per account. | A growing delay per account after 5 failures plus a warning email; no hard lock. |
| Q-13 | **Review account sample transactions** cannot be deleted (append-only ledger). | Accept that the list grows; hide them with a flag later if needed. |
| Q-14 | **Push receipts** (to remove dead tokens). | Yes, before the mobile app launches; not needed for web. |
| Q-15 | **A general support ticket route** (`POST /support/tickets`); the frontend has a Support page. | Yes, add it. |
| Q-16 | **Secrets in the receipt PDF** (for example an electricity token). | No: PDFs get shared. |
| Q-17 | **Staff assigning a ticket to a colleague.** | Not now. |

## Launch gates (not code; nothing goes live until each is done)

| # | Gate |
|---|---|
| L-01 | **Legal structure for holding customer balances.** The CBN fined Paystack in 2025 for running a wallet product its licence did not allow. Wallecta has stored balances, P2P and bank withdrawals. The owner is raising it with the client and a Nigerian fintech lawyer; options are a licensed partner's wallet infrastructure, an own licence, or launching without stored balances. The build continues unchanged. |
| L-02 | CAC registration, then Paystack, VTU.ng (business verification for gift cards, KYC Tier 2 for live bills), Fleexa, Tiqwa, Maplerad, Yellow Card, Prembly or Dojah accounts. None exist yet, so everything runs with `PROVIDERS_MODE=fake` until sandbox keys arrive. |
| L-03 | **Sandbox gate:** every vendor flow passes in the vendor's sandbox before production keys are set (see `DEPLOYMENT.md`). |
| L-04 | Crypto ramp: legal check on Nigerian SEC rules before `FEATURE_CRYPTO_RAMP` is turned on. |
| L-05 | VPS: WebSocket Nginx block, Redis `noeviction`, off-server backups, KYC storage rules (`DEPLOYMENT.md`). |
