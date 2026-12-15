# Task: wallet (wave 1)

Area `wallet`. The only module that moves money. Read `ARCHITECTURE.md` sections 6 to 8 twice.
Owns `src/modules/wallet/**`, `prisma/schema/wallet.prisma`, the Paystack adapter in `src/providers/payments/`.
Reference (ideas only): Dandelionz `transactions/models.py` (`Wallet._apply`), `wallet_checkout.py`
(holds, releases, sweeper), `PaystackWebhookView`, `users/services/payout_service.py`.

## Build the interface in `CONTRACTS.md` section 8, replacing the stubs

- **Ledger core.** One internal function applies every movement: transaction, lock wallet rows
  (`FOR UPDATE`, ascending id for two wallets), read after lock, check, write `LedgerEntry` rows with
  deterministic idempotency keys, update cached balances, update status conditionally. Emit
  `wallet:updated` and `transaction:updated` after commit.
- **Buckets (decisions D-01, D-13).** Spend order `BONUS` (only if `useBonus`), `RESTRICTED`, `AVAILABLE`.
  By category: `BILLS`, `ESIM`, `FLIGHT` may use all three (bonus only if the caller sets `useBonus`);
  `WITHDRAWAL`, `P2P`, `GIFTCARD` (buy), `CRYPTO`, `CARD` use `AVAILABLE` only. `WalletHold` records
  how much came from each bucket; release and refund return money to the same buckets.
- **Flow functions:** `reserveDebit`, `openCredit`, `beginProviderCall`, `settleTransaction`,
  `creditNow`, `debitNow`, `refundTransaction`, `createWallet`, `getBalances`, `getTransaction`,
  `listTransactions`, `registerStatusResolver`. The same `(userId, idempotencyKey)` returns the same
  transaction. State changes are conditional updates; a conflicting outcome on a final state moves no
  money and sets `needsReview`.
- **Revenue facts (D-25, D-26).** Persist `cost`, `profitSpread` and `pricingSnapshot` from `NewTransaction` when the
  transaction is created, and update `costNgn` and `profitSpreadNgn` at settlement when the success outcome
  carries the real `costNgn`. Add a daily check that every settled purchase satisfies
  `profitSpreadNgn = amountNgn + feeNgn - costNgn` and report exceptions. Expose `chargedNgn` (amount plus fee)
  in transaction responses. Funding records the gateway fee as `costNgn`.
- **Limits** (under the lock, `Africa/Lagos` day): `kyc.dailyLimitsNgn` from `SystemSetting`; Tier 0 can fund up to
  NGN 50,000 a day and buy airtime and data; P2P needs Tier 1.
- **Referral (D-13, D-24):** on `SUCCESS` of a margin-earning bills, eSIM, gift card or flight
  transaction, credit `max(0, profitSpreadNgn) * rate` to the referrer's `BONUS` bucket, once
  (ledger key `referral:<transactionId>`). Skip suspended, deleted and sandbox referrers. Never convert bonus to withdrawable money.
- **Settlement sweeper** (queue `settlement`, every 2 minutes): find `PROCESSING` transactions whose
  `nextRequeryAt` is due, and `PENDING` ones older than 5 minutes with no provider reference; call the
  resolver registered for the category; apply `settleTransaction`. Back off (30s, 1m, 2m, 5m, 15m);
  after 24 hours set `needsReview` and alert Telegram. **Never refund on `pending`.**
- **Daily ledger check job:** per wallet and bucket, credits minus debits equals the cached balance; alert on any difference.

## Money in and out

- **Funding.** `POST /wallet/fund/initialize` (Paystack checkout, reference ours). Webhook
  `charge.success` (and the verify endpoint) credits amount minus the pass-through fee (1.5% capped
  NGN 2,000; flat NGN 50 for dedicated account transfers; fees are `SystemSetting`s). Channel `card`
  goes to `RESTRICTED`; bank transfer, USSD and dedicated account go to `AVAILABLE`. Check amount,
  currency and reference against the vendor's verify call.
- **Dedicated account** `POST /wallet/virtual-account` for Tier 1+ when `FEATURE_DEDICATED_VIRTUAL_ACCOUNTS`.
- **Bank payout** `requestBankPayout` (one pipeline), used by the withdrawal route after PIN and, above
  NGN 50,000, Email OTP. Flat NGN 50 fee. Auto when `FEATURE_AUTO_BANK_PAYOUTS` and the amount is at most
  `autoPayoutLimitNgn` (default 200,000), else `PENDING_MANUAL_PAYOUT` with a `Withdrawal` row and a Telegram alert.
  Paystack transfers finish by webhook: `transfer.success`, `transfer.failed`, `transfer.reversed`
  (a reversal after success refunds). Admin approve and reject routes (`FINANCE_OPS`) with an audit row.
- **P2P** `POST /wallet/p2p` by username or email, free, Tier 1, PIN, idempotent, no transfers
  to or from review sandbox accounts, none to yourself.
- **Admin:** credit or debit adjustment with reason and audit row (`FINANCE_OPS`), retry, refund.
- **Reads:** `GET /wallet` (balances as strings), `GET /wallet/transactions` with filters and pagination, `GET /wallet/transactions/:id`, `GET /wallet/banks`, `POST /wallet/resolve-account`.

## Step 0 (Paystack)

Verify against current Paystack docs: signature (`x-paystack-signature`, HMAC-SHA512 of the raw body),
transaction verify, dedicated accounts and their requirements, transfer recipient and transfer APIs,
the OTP setting for transfers, webhook event names, test-mode behaviour. Write them in the handoff.

## Done when

All the money tests in `ARCHITECTURE.md` section 15 pass, including 20 concurrent debits on one
wallet, replayed webhooks, replayed idempotency keys, a `pending` outcome, bucket rules, limits and
the ledger invariant. Handoff lists every route's shapes for the frontend contract.
