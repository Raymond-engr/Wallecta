# Handoff: wallet

Status: complete
Base commit: `021deb0` (`origin/staging`, with platform-followups and comms merged) · Last updated: 2026-12-17

## Purpose

The wallet owns every naira that moves: a double-entry ledger with four buckets, holds, idempotent
settlement, funding over Paystack, bank payouts, P2P, referral bonuses, the settlement sweeper and the
daily integrity checks. It also ships the Paystack adapter (`src/providers/payments/`). Other modules
never touch a balance: they call the functions below.

## Public interface

Exported from `modules/wallet/index.ts` (signatures follow CONTRACTS section 8; additions are marked +).

| Function | Behaviour | Throws |
|---|---|---|
| `createWallet(userId, tx)` | Makes the wallet in the caller's transaction. Safe to repeat (upsert). | |
| `getBalances(userId)` | `{ available, restricted, bonus, locked }` as Decimals. | `NOT_FOUND` |
| `reserveDebit(input, tx?)` | Takes `amount + fee` out of the buckets the category may spend and parks it in `LOCKED` (a `WalletHold` records the split). Creates a `PENDING` transaction. The same `(userId, idempotencyKey)` or `reference` returns the same row, in whatever state it is now. + `input.useBonus` allows `BONUS` for BILLS, ESIM, FLIGHT only. | `INSUFFICIENT_FUNDS`, `LIMIT_EXCEEDED`, `IDEMPOTENCY_KEY_REUSED` (same key, different category or amount), `CONFLICT` (reference belongs to someone else) |
| `openCredit(input, tx?)` | A `PENDING` credit. No money moves until it settles. | |
| `beginProviderCall(transactionId)` | `PENDING -> PROCESSING`. True for exactly one caller; only that caller may call the provider. | |
| `settleTransaction(id, outcome, opts?)` | Applies a `ProviderOutcome`. `success` captures the hold (debit) or credits `amount - fee` to `AVAILABLE` (credit), and pays the referral bonus. `failed` releases the hold to the buckets it came from. `pending` keeps the money held and schedules a re-query; it never refunds. An outcome that contradicts a final state moves no money, sets `needsReview` and alerts ops. A `success` for a credit to a deleted account is not paid in: the transaction stays open, is flagged and ops are told. A `success` outcome carrying `costNgn` rewrites `costNgn` and recomputes `profitSpreadNgn`. | `NOT_FOUND` |
| `creditNow(input & { bucket }, tx?)` | A finished credit in one step. | `IDEMPOTENCY_KEY_REUSED` |
| `debitNow(input, tx?)` | A finished debit in one step, no hold. A debit with category `ADJUSTMENT` and no bucket named spends `RESTRICTED` first, then `AVAILABLE`, and never `BONUS` (identity's review account reset depends on this). (+ third optional argument `only: SpendBucket[]`, used by admin adjustments.) | `INSUFFICIENT_FUNDS`, `LIMIT_EXCEEDED` |
| `refundTransaction(id, { reason, actorId? })` | `SUCCESS -> REFUNDED`, returning exactly what the ledger still shows taken from each bucket. Asking twice returns the same row. Writes an audit row when `actorId` is given. A P2P transfer, a credit, or an unfinished transaction cannot be refunded. | `CONFLICT`, `NOT_FOUND` |
| `transferP2P({ fromUserId, toUserId, amount, note?, idempotencyKey?, reference? })` | Two `SUCCESS` transactions, both wallets locked lowest id first, `AVAILABLE` money only. Returns `{ debit, credit }`. Sender needs Tier 1 and daily room. | `VALIDATION_ERROR` (yourself), `KYC_TIER_REQUIRED`, `NOT_FOUND` (recipient missing, deleted, suspended, staff, or on the other side of the sandbox line), `INSUFFICIENT_FUNDS`, `LIMIT_EXCEEDED` |
| `requestBankPayout({ userId, amount, bank, source, reference?, idempotencyKey? })` | The one payout pipeline. The wallet pays `amount` plus the withdrawal fee (default NGN 50). `bank` is `{ bankCode, accountNumber, accountName, bankName? }`. Auto when `FEATURE_AUTO_BANK_PAYOUTS` is on and `amount <= wallet.autoPayoutLimitNgn`, else `PENDING_MANUAL_PAYOUT`. A retry with the same key carries on from where it stopped and sends once. Returns the transaction (usually not final: check `status`). | `KYC_TIER_REQUIRED` (source `USER` only), `VALIDATION_ERROR` (range NGN 100 to 10,000,000), `INSUFFICIENT_FUNDS`, `LIMIT_EXCEEDED` |
| `getTransaction(userId, id)` | Owner only. | `NOT_FOUND` |
| `getTransactionByReference(userId, reference)` | + Owner only, ignores case and spaces. Requested by comms. | `NOT_FOUND` |
| `listTransactions(userId, filters)` | `{ items, total }`, newest first. | |
| `registerStatusResolver(category, fn)` | How the sweeper re-asks a vendor. Call at import time (the worker imports every module). The same function twice is fine; a different one for the same category throws. | `INTERNAL_ERROR` |
| `getWithdrawalFee()` | + The current flat withdrawal fee. | |
| `notifyWalletChange(events)` | + Sends `wallet:updated` / `transaction:updated`. Call it yourself after your own transaction commits when you passed `tx` to a wallet function: with a caller `tx` the wallet sends nothing. | |
| types | `NewTransaction`, `Balances`, `ProviderOutcome`, `TransactionFilters`, `BankPayoutRequest`. | |

### Rules for modules that sell things

- Debit with `reserveDebit`, win `beginProviderCall`, call the vendor, then `settleTransaction`. Pass
  `cost`, `profitSpread` (or just `cost`: for a purchase the wallet derives `amount + fee - cost`) and a
  `pricingSnapshot` at creation. Return `costNgn` on the success outcome when the vendor reports the real one.
- Register a resolver for your category with `registerStatusResolver`. A resolver reports only what the
  vendor says: `failed` for a definite no, `pending` for anything else. With none registered the sweeper
  alerts ops once a day per category and keeps the money held.
- A gift card or crypto sale paid out to a bank: credit the wallet first (`openCredit` then settle), then
  call `requestBankPayout` with `amount` **net of the withdrawal fee** (use `getWithdrawalFee()`).
- Referral bonuses are paid by the wallet. Do not pay your own.
- Tier 0 may only buy airtime and data. The wallet cannot tell airtime from electricity (both are `BILLS`),
  so the bills module must gate that itself.

## HTTP endpoints

Base `/api/v1`. Money is a decimal string everywhere. Every `POST` that moves money needs an
`Idempotency-Key` (UUID). Errors use the standard envelope.

### User

| Method and path | Middleware | Request | Response `data` | Error codes |
|---|---|---|---|---|
| `GET /wallet` | rateLimit, auth | | `{ available, restricted, bonus, locked, currency: "NGN", withdrawable, spendable }` (`withdrawable` = available, `spendable` = available + restricted) | `UNAUTHORIZED` |
| `GET /wallet/transactions` | rateLimit, auth, validate | query `page, limit, category, status, from, to` | `Transaction[]` + `meta` | `VALIDATION_ERROR` |
| `GET /wallet/transactions/:id` | same | | `Transaction` | `NOT_FOUND` (also for someone else's) |
| `GET /wallet/banks` | rateLimit, auth | | `[{ name, code }]` (cached 1 h) | `PROVIDER_UNAVAILABLE` |
| `POST /wallet/resolve-account` | rateLimit (20/min), auth, validate | `{ bankCode, accountNumber }` | `{ accountName, accountNumber }` | `PROVIDER_REJECTED` (422), `PROVIDER_UNAVAILABLE` |
| `POST /wallet/fund/initialize` | rateLimit, auth, validate, idempotent | `{ amount, callbackUrl? }` | 201 `{ reference, authorizationUrl, accessCode, amountNgn, estimatedFeeNgn }` | `VALIDATION_ERROR` (below minimum, callback not an allowed origin), `LIMIT_EXCEEDED`, `PROVIDER_*` |
| `GET /wallet/fund/verify?reference=` | rateLimit, auth, validate | | `Transaction` (asks Paystack, credits if paid) | `NOT_FOUND` |
| `GET /wallet/virtual-account` | rateLimit, auth | | `{ bankName, accountNumber, accountName }` | `NOT_FOUND` |
| `POST /wallet/virtual-account` | rateLimit, auth, requireFeature(`dedicatedVirtualAccounts`), requireKycTier(1) | | same | `KYC_TIER_REQUIRED`, `FEATURE_DISABLED`, `PROVIDER_*`, `CONFLICT` (being created) |
| `POST /wallet/withdraw/otp` | rateLimit (5/h), auth, requireKycTier(1) | | `{ channel: "email" }` | `KYC_TIER_REQUIRED`, `RATE_LIMITED` |
| `POST /wallet/withdraw` | rateLimit, auth, requireKycTier(1), validate, requirePin, idempotent | `{ amount, bankCode, accountNumber }`, header `x-transaction-pin`; above NGN 50,000 also header `x-otp-code` | `200` if final, `202` otherwise: `Transaction` | `KYC_TIER_REQUIRED`, `INVALID_PIN`/`PIN_REQUIRED`/`PIN_LOCKED`, `OTP_REQUIRED` (403, `data.channel: "email"`), `OTP_INVALID`, `INSUFFICIENT_FUNDS`, `LIMIT_EXCEEDED`, `VALIDATION_ERROR`, `PROVIDER_REJECTED` (account not found) |
| `POST /wallet/p2p` | rateLimit, auth, requireKycTier(1), validate, requirePin, idempotent | `{ to, amount, note? }` (`to` = username with or without `@`, or email), header `x-transaction-pin` | `Transaction` (the sender's debit, with `counterparty`) | `NOT_FOUND`, `VALIDATION_ERROR`, `INSUFFICIENT_FUNDS`, `LIMIT_EXCEEDED`, PIN codes |

The account name on a withdrawal is the one Paystack resolves; a name sent by the client is ignored.
The OTP goes out only in the OTP email (shared template). After `OTP_REQUIRED` or `OTP_INVALID` the client
sends the request again with a **new** Idempotency-Key (4xx answers are stored and replayed per key).

`Transaction` (user view):
`{ id, reference, direction, category, status, currency, amountNgn, feeNgn, chargedNgn, creditedNgn, counterparty: { username, name } | null, receiptUrl, failureReason, metadata, createdAt, settledAt }`.
`chargedNgn` is what the user paid (debit: amount + fee; credit: the gross amount). `creditedNgn` is what a
credit put in the wallet (amount - fee), `null` on a debit. `metadata` carries only `note, bankName,
accountName, accountLast4, channel, source`. `failureReason` is a fixed sentence: the vendor's words never
reach the user. Cost, margin, pricing snapshot, provider reference and review flags are never in it.
Statuses: `PENDING, PENDING_MANUAL_PAYOUT, PROCESSING, SUCCESS, FAILED, REFUNDED`.

### Admin (`/api/v1/admin/wallet`, behind `requireAuth` and a staff role, then `FINANCE_OPS`)

| Method and path | Request | Notes |
|---|---|---|
| `GET /transactions` | query `page, limit, category, status, needsReview, userId, reference` | Admin view adds `userId, costNgn, profitSpreadNgn, pricingSnapshot, providerName, providerRef, needsReview, reviewReason, requeryCount, nextRequeryAt, failureReason (raw), metadata (full)`. |
| `GET /transactions/:id` | | |
| `POST /transactions/:id/retry` | `{ reason }`, idempotent | Asks the vendor again now (even for a row flagged for review). Audit row. Open transactions only. |
| `POST /transactions/:id/refund` | `{ reason }`, idempotent | `SUCCESS` becomes `REFUNDED` (money back). An unfinished debit is closed as `FAILED` and its hold released: a decision for after checking with the vendor. Audit row. |
| `POST /adjustments` | `{ userId, direction, bucket, amount, reason }`, idempotent | Credit or debit one bucket. Audit row in the same database transaction. Not subject to daily limits. 201. |
| `POST /withdrawals/:id/approve` | idempotent | `PENDING_MANUAL_PAYOUT` only. Records the approver, sends once. |
| `POST /withdrawals/:id/reject` | `{ reason }`, idempotent | Releases the hold. |

## Data

Owned tables unchanged. **No schema change and no migration.** `Transaction.metadata` stores the checkout
`authorizationUrl` and `accessCode` for a deposit and the withdrawal summary.

Invariants (checked daily, see below):
- Per wallet and bucket: credits minus debits of `LedgerEntry` equals the cached balance, `LOCKED` included.
- `LOCKED` equals the sum of holds still `HELD`.
- Ledger keys: `<operation>:<transactionId>:<bucket>:<direction>` with operations `hold`, `capture`, `fee`,
  `release`, `credit`, `debit`, `refund`, `p2p`, `referral`. One key per leg, so a repeated step cannot post twice.
- A fee on a held debit gets its own `FEE` entry at capture. A fee on a credit never enters the wallet, so it has no entry.
- Transaction idempotency keys: client keys as given; `p2p-in:<fromUserId>:<key>` for the receiving side of a transfer;
  `referral:<sourceTransactionId>` for a referral bonus; `paystack:<paystackPaymentId>` for a dedicated-account deposit.

## Queues, jobs, events, webhooks

- Queue `settlement` (worker started by `walletModule.startWorkers`): `sweep` every 2 minutes; `requery { transactionId }`,
  booked 30 s after a payout is left `PROCESSING` (the sweeper is still the safety net).
- Queue `wallet` (new, named after the module): `ledger-check` at 03:30 and `revenue-check` at 03:45, `Africa/Lagos`.
  `ledger-check` also verifies `LOCKED` against the holds. `revenue-check` looks at purchases settled in the last 3 days
  where `profitSpreadNgn != amountNgn + feeNgn - costNgn`. Both alert Telegram and log.
- Sweeper rules: `PROCESSING` and due, or `PENDING` older than 5 minutes with no provider reference. Backoff 30 s, 1, 2, 5,
  then 15 minutes. After 24 hours: `needsReview`, one Telegram alert, and the row is left to people. `pending` never refunds.
  A stale `PENDING` withdrawal (never started) is started again, which is safe because only the caller that wins
  `PENDING -> PROCESSING` sends. An abandoned deposit checkout is closed quietly after 24 hours (no alert).
- Webhooks (`POST /api/webhooks/paystack`, ingress by platform-core): `charge.success`, `transfer.success`,
  `transfer.failed`, `transfer.reversed`, `dedicatedaccount.assign.success`, `dedicatedaccount.assign.failed`.
  `charge.success` is never trusted for amounts: the handler asks Paystack (verify) and compares status, currency,
  reference and amount. All handlers are safe to run twice.
- Emits `wallet:updated` (balances) and `transaction:updated` (user view) after commit.
- Enqueues notifications: `WALLET_FUNDED`, `P2P_RECEIVED`, `WITHDRAWAL_QUEUED` and `WITHDRAWAL_COMPLETED` (comms
  types, `data: { reference, amount }`, job ids `withdrawal-queued-<id>` / `withdrawal-completed-<id>`), `WITHDRAWAL_FAILED`
  (own type, default channels).
- Registers receipt sources for `DEPOSIT` (how it was paid), `WITHDRAWAL` (bank, account name, masked number) and
  `P2P` (the other person and the note).

## Config

No new env vars. Reads `PAYSTACK_SECRET_KEY`, `PAYSTACK_BASE_URL`, `PROVIDERS_MODE`, `FEATURE_AUTO_BANK_PAYOUTS`,
`FEATURE_DEDICATED_VIRTUAL_ACCOUNTS`. The live adapter refuses to start without the key.

`SystemSetting` keys (money is a decimal string; a malformed value falls back to the default):

| Key | Default | Seeded? |
|---|---|---|
| `kyc.dailyLimitsNgn` | `{"0":"50000.00","1":"500000.00","2":"5000000.00"}` | yes |
| `wallet.autoPayoutLimitNgn` | `"200000.00"` | yes |
| `referral.bonusRateOfMargin` | `"0.20"` | yes |
| `wallet.funding.fee` | `{"rate":"0.015","flatNgn":"0","flatWaivedBelowNgn":"2500","capNgn":"2000"}` | no |
| `wallet.funding.dedicatedFeeNgn` | `"50"` | no |
| `wallet.funding.minNgn` | `"100"` | no |
| `wallet.withdrawal.feeNgn` | `"50"` | no |
| `wallet.withdrawal.minNgn` | `"100"` | no |
| `wallet.withdrawal.otpAboveNgn` | `"50000"` | no |
| `wallet.payout.cost` | tiers 10 / 25 / 50 up to 5,000 / 50,000 / above, plus stamp duty 50 from 10,000 | no |

## Rules that must not be broken

- A wallet is locked (`FOR UPDATE`, lowest id first) only in `lockWallets`, and read **after** the lock. Anything that
  touches two wallets (P2P, a purchase that pays a referral) locks both together in that order, so none can deadlock.
- Never call a provider inside a database transaction. Never auto-retry a vendor POST: re-query.
- Every status change is a conditional update; the money legs are posted only by the caller that won it.
- Credit a deposit only from what Paystack's verify call returned. Never from the webhook body.
- `pending` never refunds. A vendor lookup that fails is `pending`, never `failed` (the adapter's `verifyTransfer` guarantees this).
- A late answer that contradicts a final state moves no money.
- `BONUS` money is spend-only and is never converted to withdrawable money. Card money (`RESTRICTED`) cannot be withdrawn or sent.
- Admin changes to money write an `AuditLog` row with a reason in the same transaction.
- The ledger is append-only (a database trigger refuses UPDATE and DELETE). A refund is a new entry.

## Decisions

1. **Daily limits.** `kyc.dailyLimitsNgn[tier]` caps, per Lagos calendar day, separately: (a) deposits credited (`DEPOSIT`,
   `SUCCESS`, by `settledAt`) and (b) money going out (purchases, withdrawals, P2P; amount + fee; held money counts, a failed
   transaction frees its room). Checked under the wallet lock. Staff adjustments are exempt. D-11 left per-day versus lifetime
   open; this is per day.
2. **Over-limit deposit.** The money has already reached Paystack, so it is not refused: it is left `PENDING` with `needsReview`
   and an alert, and not credited. A person decides.
3. **Funding fee is set at settlement**, because the channel is unknown when the checkout starts. The user receives `amount - fee`
   (deduction model). `initialize` returns an estimate. Fee rounds up to the kobo.
4. **Channel to bucket.** `bank`, `bank_transfer`, `ussd`, `dedicated_nuban` are `AVAILABLE`. Everything else (card, Apple Pay, QR,
   anything new) is `RESTRICTED`: the safe side.
5. **Gateway fee as cost.** A deposit's `costNgn` is Paystack's own fee from verify, so its margin (`fee - cost`) can be honestly
   negative. A payout's cost is estimated from `wallet.payout.cost` when it is created, and Paystack charges only for a successful
   transfer, so on a `FAILED` payout that figure was never incurred: margin reports must count `SUCCESS` rows only.
6. **Tier 1 to withdraw.** The brief does not say; Tier 0 funds up to NGN 50,000 a day, and letting it withdraw would make the wallet
   a pass-through. Relax by removing `requireKycTier(1)` on `/wallet/withdraw` and the check in `requestBankPayout`.
7. **Late payment on a closed deposit** is flagged for a person, not credited (a `FAILED` row stays `FAILED`). Use an admin credit.
8. **Refund of a withdrawal reversed by Paystack** returns amount and fee.
9. **Replay returns the row in whatever state it is in.** Callers must look at `status`.
10. **OTP check sits in the controller, after `idempotent()`**, so an `OTP_REQUIRED` answer is stored per key like any 4xx.
    A retry that finds its own withdrawal does not ask for a second code (the code is single use).
11. **Referral is paid inside the settling transaction**, with both wallets locked together, so a bonus cannot be lost or doubled.
    It is not clawed back when the purchase is later refunded (see Open questions).
12. **Review sandbox (D-03).** Sandbox accounts use the fake provider only and can pay only other sandbox accounts. The brief's
    shorter wording ("to or from") would also block sandbox to sandbox; D-03 wins.
13. **`profitSpread` default.** When a caller gives `cost` but no `profitSpread`, the wallet derives it for purchases, withdrawals
    and deposits. A module that prices a sale itself (gift card or crypto sell) keeps the margin it set.
14. **Additions beyond the brief:** `GET /wallet/fund/verify`, `GET /wallet/virtual-account`, `POST /wallet/withdraw/otp`, the
    `wallet` queue, `getTransactionByReference`, `notifyWalletChange`, `getWithdrawalFee`.
15. **The wallet reads user facts directly** (tier, sandbox, suspended, deleted, referrer, role, display names) in
    `wallet.accounts.ts`, the one file that does. See Requests.
16. **A bucketless `ADJUSTMENT` debit spends card money first** (`RESTRICTED`, then `AVAILABLE`, never `BONUS`). The identity module's
    review reset calls `debitNow({ category: 'ADJUSTMENT' })` for exactly that, so with the wallet's first draft (available only) it would
    have taken the wrong bucket without any error. The admin adjustment route always names its bucket.
17. **Nothing is paid into a deleted account.** A deposit, a dedicated-account payment or a vendor credit that arrives after the account was
    deleted (identity deletes only when available, card-funded and locked money are zero, so a payment that lands later would be stranded in a
    wallet nobody can open) is left open with `needsReview` and an alert. A person decides. A transfer to a deleted user is simply "not found".
18. **No history hiding for review accounts.** Identity asked whether the wallet could hide a reviewer's sample transactions after a reset.
    The ledger is append-only and hiding needs a flag on `Transaction`, a schema change outside this task. Not built.

## Step 0: Paystack, checked against the current docs (read on 2026-12-17; the pages are Paystack's stored copies dated 2026-12-16)

- **Webhook signature.** `x-paystack-signature` (HMAC-SHA512 of the raw body with the secret key) is still sent but is **deprecated**.
  Paystack now sends `Paystack-Signature: t=<unix>,v1=<keyId>:<signature>`, an HMAC-SHA512 over `<t>.<raw body>` with a separate signing
  secret (`whsec_...`, one for test and one for live) and a 300 second tolerance; while a secret is being rotated there are two `v1`
  values. The legacy header keeps being sent for as long as the integration holds its secret key (deleting the key stops it). The platform
  verifier checks the old header only, so it works today; see Requests. Paystack also publishes three webhook source IPs
  (`52.31.139.75`, `52.49.173.169`, `52.214.14.220`, test and live), retries a failed live delivery every 3 minutes four times and then
  hourly for up to 72 hours, and warns that a resend is not idempotent: every handler here is safe to run twice.
- **Verify** `GET /transaction/verify/:reference`: `amount` in kobo, `currency`, `channel`, `fees` (kobo), and a status of
  `success, failed, abandoned, ongoing, pending, processing, queued, reversed`. Anything not `success`, `failed`, `abandoned` or
  `reversed` is treated as pending.
- **Dedicated accounts** need a registered Nigerian business that has gone live. Flow: create a customer, then `POST /dedicated_account`
  (returns the account), or the single-step `POST /dedicated_account/assign`, which is asynchronous and reports through
  `dedicatedaccount.assign.success` / `.failed`. Some business categories (financial services is one) must also give identity details
  (BVN, account number, bank code) to validate the customer. A payment arrives as `charge.success` with channel `dedicated_nuban`.
- **Transfers.** `POST /transferrecipient` (type `nuban`), then `POST /transfer` (`source: balance`, kobo amount, recipient code,
  `reference`). **The reference must be lowercase letters, digits, `-` and `_`, 16 to 50 characters**; ours are uppercase, so the adapter
  sends the lowercase form and the webhook handler maps it back. Statuses: `pending, success, reversed, failed, otp, abandoned, blocked,
  rejected, received`. `otp` means the account still asks a person to approve transfers: it can never finish unattended, so the adapter
  reports `pending` and logs an error. Turn the confirmation off in the Paystack dashboard's transfer settings before going live.
  Retrying with the same reference is Paystack's own protection against double payment; this code does not retry, it re-queries.
  Transfers are available to registered businesses only (L-02).
- **Pricing (public pricing page).** Local card, bank and USSD: 1.5% plus NGN 100 (the NGN 100 waived under NGN 2,500), capped at NGN 2,000.
  Transfers out, per successful transfer: NGN 10 up to 5,000, NGN 25 up to 50,000, NGN 50 above, **plus a flat NGN 50 stamp duty on any
  transfer of NGN 10,000 or more** (Nigeria Tax Act 2025, since 2026-02-18; a separate, non-refundable line that Paystack does not keep).
  Dedicated account payments: 1% capped at NGN 300. See Open questions for what this does to margin.
- **Test mode.** The dedicated-account bank in test mode is `test-bank` (the adapter picks it from an `sk_test` key).

## Integration with identity (checked against `origin/server` at `834c672`, which is not yet on `staging`)

Identity's own tests mock the wallet and the wallet's tests mock identity, so the two were put together and run. What touches what:

| Identity does | The wallet's side | Result |
|---|---|---|
| `createWallet(user.id, tx)` in the registration transaction | upsert, safe to repeat | works; covered end to end (register, verify email, `GET /wallet`) |
| `getBalances` before account deletion (blocks on available, card-funded and locked, not bonus) | returns Decimals `available, restricted, bonus, locked` | works |
| Review reset: `debitNow({ category: 'ADJUSTMENT' })` then `creditNow` | a bucketless `ADJUSTMENT` debit used to spend `AVAILABLE` only | **fixed** (Decision 16). Run through identity's real job: restores NGN 250,000 available, bonus untouched, repeat-safe |
| `findUserByHandle` / `getUserContact` | P2P, withdrawal code, funding, dedicated account | works against identity's real directory; sandbox separation is the wallet's job and is enforced |
| Deletion tombstones the user | wallet must not take money for a deleted account | **fixed** (Decision 17) |
| `users` and `auth` build schemas from each other's exports while loading | the wallet is imported by both | **a bug in identity's `users.schema.ts` that only appears with the real wallet; see below** |

**The load-time bug.** `users.schema.ts` read `nameSchema` and `emailSchema` from `auth` while its module loaded. The real registry loads `auth`
first, and `auth` imports the wallet (for `createWallet`), which imports `users` (for the directory), which imports `auth` while it is still
half loaded. The name fields crashed startup with a `TypeError`. The email field did not crash anything: it built a broken schema, so
`POST /account/deletion-request` answered 500 for every request, which no test noticed. The wallet only calls `users` inside functions, as the
project's rule requires; the load-time use was the other side's. The fix is two schemas wrapped in `z.lazy` and is in `integration.patch`
(commit `fix(server/users)`), not here, because the file does not exist on `staging`. Apply it after both identity and the wallet are in.
Until then, identity's `module-imports.test.ts` ("the full registry") fails and the app's public deletion-request route is broken.

`integration.patch` also holds `tests/integration/identity-wallet.test.ts` (10 tests, real modules behind `createApp()`): signup creates the
wallet, P2P through the real directory, the withdrawal code email, deletion blocked by balances (not by bonus), a late deposit held after
deletion, the review reset with identity's real job, and the full registry validating the public route. Each fix above was reverted in turn to
confirm the tests fail without it.

## Verified / not verified

Verified (against Postgres 16 and Redis 7, with the committed migration applied; migrations were applied by running the migration SQL, not
`migrate deploy`):
- `npm run typecheck`, `npm run lint` (no warnings), `npm run lint:selftest` (28 of 28), the TypeScript compile step of the build.
- `npm test` on `staging` plus this patch: 82 files, 785 tests, none skipped (staging alone: 60 files, 625). With identity and
  `integration.patch` as well: 97 files, 936 tests, all passing. The wallet adds about 180 cases, including 20 parallel
  debits on one wallet, five identical idempotency keys at once, replayed webhooks, parallel webhook plus verify, opposing P2P
  transfers in parallel (no deadlock), a `pending` outcome, bucket rules, limits, the ledger and revenue checks, and a real BullMQ worker
  run of the sweep, the requery job and the daily check.

Not verified:
- **Nothing was run against Paystack.** The sandbox cannot reach it and there are no keys. The adapter is tested against a stubbed HTTP
  client; its response shapes come from the docs. Before launch, run each vendor flow in Paystack's test mode (L-03): checkout and
  `charge.success`, a transfer to a test account, `transfer.success` / `failed` / `reversed`, a dedicated account, and the OTP setting.
- `npm run build` as a whole (its `db:generate` step downloads a Prisma engine from `binaries.prisma.sh`, unreachable here).
- Email rendering in a real mail client.

## Requests

- **platform-core / config (webhooks):** add an optional `PAYSTACK_WEBHOOK_SECRET` to the env schema and `.env.example`, and make
  `paystackVerifier` accept `Paystack-Signature` (timestamp, 300 s tolerance, signing secret) in addition to the deprecated header.
  `src/config/**` and the verifier are not the wallet's.
- **identity / users:** (1) `createWallet` in the registration transaction and `referredById` at registration: both are already done in
  identity's patch. (2) Still open: export what `wallet.accounts.ts` reads today (kyc tier, `isReviewSandbox`, suspended, deleted,
  `referredById`, role, display name by id), so that file can call public functions instead of reading `User`. (3) Apply `integration.patch`
  (the `z.lazy` schemas) after identity and the wallet. `findUserByHandle` and `getUserContact` are used as specified; `findUserByHandle` is
  given the raw `to` value (with or without `@`).
- **merge order:** if identity lands before the wallet, `git am` of this patch stops on `src/modules/__tests__/registry.test.ts` (identity edits
  the same lines). Keep both sides: admin routes on `admin, support, wallet` and workers on `notifications, users, wallet, webhooks` (compare
  sorted), and delete the "async stubs reject" test, because nothing is a stub any more. `followup-stubs.test.ts` merges cleanly.
- **receipts / comms:** `getTransactionByReference` now exists. The wallet imports `receipts` to register its sources, so if `receipts`
  also imported `wallet` the two modules would form a cycle (ARCHITECTURE 4.4). Either keep `receipts.transaction.ts` as the one
  direct read, or have the integrator break the cycle another way. I did not edit that file.
- **seed (platform):** optionally seed the unseeded keys in the table above. Code defaults apply without them.
- **CONTRACTS.md:** document `getTransactionByReference`, `notifyWalletChange`, `getWithdrawalFee`, `BankPayoutRequest.bank.bankName?`,
  the extra `transferP2P` arguments (`idempotencyKey`, `reference`) and `reserveDebit`'s `useBonus`.
- **Paystack dashboard (operations):** point the webhook at `POST /api/webhooks/paystack`; turn off transfer confirmation (OTP); confirm
  the account is allowed to use Transfers and dedicated accounts.
- **bills, giftcards, esims, flights, cards, crypto:** see "Rules for modules that sell things" above.

## Open questions

1. **Margin.** With the owner's fee rules the wallet loses money in places: card funding is charged 1.5% capped at 2,000 but Paystack
   charges 1.5% plus NGN 100 (about NGN 100 short per funding of NGN 2,500 or more, unless `flatNgn` is set to `"100"`); a dedicated-account
   deposit pays Paystack up to NGN 300 against a NGN 50 fee; a withdrawal of NGN 10,000 or more costs about NGN 75 to 100 against a NGN 50
   fee. All are `SystemSetting`s. Do you want to change the fees, or accept the loss?
2. **Limits.** Is the tier's daily number meant to cap deposits and outflow separately (as built), only outflow, or a lifetime total (D-11)?
3. **Tier 1 to withdraw** (Decision 6): keep, or let Tier 0 withdraw?
4. **Dedicated accounts and BVN.** If Paystack requires identity validation for our business category, `createDedicatedAccount` needs a BVN
   (or account number and bank code) that only the kyc module holds. The adapter does not send one yet.
5. **Referral on refund.** Should a bonus be taken back (from `BONUS`, up to what remains) when the purchase that earned it is refunded?
6. **Cycles.** CONTRACTS makes `users` and `wallet` call each other (`createWallet`, `findUserByHandle`, `getUserContact`), and the wallet now
   also imports `notifications` (type names) and `receipts` (sources). Calls are made inside functions, so loading works, but ARCHITECTURE 4.4
   forbids cycles. Same family as the `users` and `notifications` question in the comms handoff.
7. **Payee name check.** A withdrawal goes to any account the user names. Should the resolved account name have to match the KYC name?

## File map

`src/providers/payments/`
- `types.ts`: the `PaymentsProvider` interface (adds `createTransferRecipient`; verify returns channel, gateway fee and receiving account).
- `paystack.ts`: the Paystack adapter. `paystack.helpers.ts`: kobo conversion, transfer reference, status mapping, response schemas.
- `fake.ts`: the fake (adds `setPayment`, `createTransferRecipient`, hashed dedicated-account numbers). `index.ts`: factory.
- `__tests__/paystack.*.test.ts`: adapter tests against a stubbed HTTP client.

`src/modules/wallet/`
- `index.ts`: public interface and `walletModule`.
- `wallet.types.ts`, `wallet.constants.ts` (spend order, categories, Lagos day, backoff, ledger keys), `wallet.settings.ts` (setting readers).
- `wallet.accounts.ts`: the one file that reads user facts.
- `wallet.ledger.ts`: lock, post legs, plan spend. The only place a wallet is locked or a balance written.
- `wallet.rows.ts` (create and find transactions), `wallet.limits.ts`, `wallet.revenue.ts` (profit derivation), `wallet.referral.ts`.
- `wallet.service.ts` (reserve, open, credit-now, debit-now, reads), `wallet.hold.ts` (capture, release), `wallet.settlement.ts`
  (begin, settle), `wallet.refund.ts`, `wallet.resolvers.ts`.
- `wallet.funding.ts` (checkout, verify, dedicated payments), `wallet.deposit.ts` (credit a verified deposit), `wallet.funding.fees.ts`,
  `wallet.virtual-account.ts`, `wallet.banks.ts`.
- `wallet.p2p.ts`; `wallet.payout.ts` (pipeline, approve, reject), `wallet.payout.fees.ts`, `wallet.payout.notify.ts`.
- `wallet.sweeper.ts`, `wallet.checks.ts` (ledger and revenue checks), `wallet.jobs.ts` (workers and schedules).
- `wallet.webhooks.ts`: Paystack event handler.
- `wallet.events.ts` (socket events, `withWalletTx`), `wallet.presenter.ts` (user and admin views), `wallet.receipts.ts`.
- `wallet.schema.ts`, `wallet.controller.ts`, `wallet.routes.ts`, `wallet.admin.controller.ts`, `wallet.admin.routes.ts`.
- `__tests__/kit.ts` (users, wallets, ledger assertion) and the `*.test.ts` files, one per area.

Edited outside the wallet because they assert the old stubs: `src/providers/__tests__/factory.test.ts` (the live payments adapter now exists),
`src/modules/__tests__/registry.test.ts` and `followup-stubs.test.ts` (comms edits the same lines: keep both sides).
