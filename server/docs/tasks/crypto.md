# Task: crypto (wave 3, product phase 2)

Area `crypto`: web-only, non-custodial buy and sell. Owns `src/modules/crypto/**`,
`prisma/schema/crypto.prisma`, `src/providers/crypto/`. Needs `FEATURE_CRYPTO_RAMP`, KYC Tier 2 and
`X-App-Surface: web_main` from the main origin (`requireMainWeb` runs first, so companion and mobile
get `403 SURFACE_RESTRICTED`). Launch gate L-04 (Nigerian SEC rules) applies before the flag is on.

## Step 0 (Yellow Card)

This is the least verified vendor. Confirm from current docs and the vendor's terms: business API
access for a company like Wallecta, sending to a customer's own external address for USDT (TRC-20,
BEP-20, Solana), USDC (BEP-20, Polygon), BTC and SOL, off-ramp deposit addresses, quote and rate
behaviour, webhook signature and events, sandbox, and any licensing the vendor requires of its
partners. If an asset or flow is not offered, drop it and say so; do not invent it.

## Build

- `GET /crypto/rates` (public rate preview per asset, cached), `POST /crypto/buy` (asset, network,
  `fiatAmountNgn`, `destinationWalletAddress`), `POST /crypto/sell/quote`, `POST /crypto/sell/confirm`.
- Validate addresses per network (TRON base58check, EVM EIP-55 for BEP-20 and Polygon, Solana base58,
  Bitcoin); a wrong network or malformed address is `VALIDATION_ERROR`, never a guess.
- **Buy:** wallet `AVAILABLE` only; standard money flow; `txHash` arrives by webhook; the destination
  address is part of the idempotent request and never editable after.
- **Sell:** `CryptoTrade` is created `QUOTED` with no transaction and a 20-minute lock
  (`quoteExpiresAt`); confirm creates the single-use deposit address and opens the credit
  transaction; on confirmed deposit the wallet is credited (`settleTransaction`) or `requestBankPayout` is called.
  Email OTP for any payout. Expire quotes with a job on queue `crypto`. Under- and over-payment
  rules: pay the received amount at the locked rate within a tolerance, otherwise `needsReview`.
- Large trades go to `needsReview` for `FINANCE_OPS`. Wallecta never holds a crypto balance.
- Status resolver for `CRYPTO`, webhook handler (`YELLOWCARD`), Telegram alerts.

## Done when

Surface, tier and flag gates tested; all outcomes tested; address validators have table tests;
handoff records what the vendor does and does not support.

## Integration facts (wave 0 and 1 are merged)

- Read "Rules for modules that sell things" in `docs/handoff/wallet.md`. A crypto sell paid to a bank: credit the wallet first,
  then `requestBankPayout` net of `getWithdrawalFee()`. Buy spends `AVAILABLE` only.
- `CryptoTrade.transactionId` is nullable and a quote has no transaction. Use `pricingSnapshot` on the quote; for sells apply the
  spread against the customer (see the pricing open question in `docs/handoff/platform-followups.md`).
- Register `registerStatusResolver('CRYPTO', ...)`. Surface gating: `requireMainWeb` then `requireFeature('cryptoRamp')`.
