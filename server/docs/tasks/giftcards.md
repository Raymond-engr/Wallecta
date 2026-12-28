# Task: giftcards (wave 2)

Area `giftcards`: buy gift cards and sell e-codes (tier A only). Owns `src/modules/giftcards/**`,
`prisma/schema/giftcards.prisma`, `src/providers/giftcards/`. Decision: physical card photos and a
manual desk are deferred; `PHYSICAL` rates may exist but selling one is rejected with a clear message.

## Step 0 (VTU.ng gift cards; verify)

VTU.ng's docs on 2026-12-09 listed gift card endpoints under `/v1/gift-cards`: buy (countries,
products, calculate, buy with an `expected_amount_ngn` guard against price moves) and sell (catalog,
rates, sell with an e-code or card image), and said live access needs **business verification**
(CAC). The owner has no live access yet: build against the fake adapter and the sandbox. Confirm
statuses, async behaviour, webhook events, code delivery, rate and settlement behaviour, and write them down.

## Build

- `GET /giftcards/rates` public (no auth; rate limited and cached) with brands, countries, min and max
  USD, `userRateNgn`. `GET /giftcards/catalog` for buying.
- **Sell** `POST /giftcards/sell`: brand, country, `amountUsd`, `cardCode`, `payoutDestination`
  (`WALLET` default, or `BANK` with bank details). Tier 1, PIN, idempotency. Reject a code already
  sold (`codeHash` partial unique index). Encrypt the code. `openCredit`, submit to the vendor, then
  `settleTransaction`; success credits the wallet, or calls `requestBankPayout` for `BANK`.
  `profitSpreadNgn = (wholesaleRateNgn - userRateNgn) * amountUsd`.
- **Never pay a rate above what the vendor pays.** If the vendor's wholesale rate falls below
  `userRateNgn`, disable the rate and alert Telegram.
- **Buy** `POST /giftcards/buy`: wallet `AVAILABLE` only (decision D-01), price from the vendor plus
  markup, send `expected_amount_ngn`, standard money flow, code and PIN encrypted at rest and shown on
  the order and receipt.
- Admin routes (`FINANCE_OPS`): rates editor with audit rows. Status resolver and webhook handler for `GIFTCARD`.

## Done when

All three outcomes tested for buy and sell, duplicate code rejected, negative spread blocked, codes
never appear in logs, handoff has the shapes.

## Integration facts (wave 0 and 1 are merged)

- Read "Rules for modules that sell things" in `docs/handoff/wallet.md`. For a sale paid to a bank: credit the wallet first, then
  `requestBankPayout` with the amount **net of `getWithdrawalFee()`**.
- Register `registerStatusResolver('GIFTCARD', ...)` and `registerReceiptSource('GIFTCARD', ...)`; never put a code in a log, a
  notification or a push. Gift card **buy** spends `AVAILABLE` money only.
- Pricing: for sells the customer is paid, so apply the spread as `rate x (1 - spreadPercent / 100)` from the snapshot (see the open question in `docs/handoff/platform-followups.md`).
- Live VTU.ng access needs business verification (launch gate L-02): build and test against the fake adapter and the sandbox.
