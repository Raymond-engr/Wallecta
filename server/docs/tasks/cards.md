# Task: cards (wave 3, product phase 2)

Area `cards`: USD and NGN virtual cards. Owns `src/modules/cards/**`, `prisma/schema/cards.prisma`,
`src/providers/cards/`. Needs `FEATURE_VIRTUAL_CARDS` and KYC Tier 2. Everything answers
`503 FEATURE_DISABLED` while the flag is off.

## Step 0 (Maplerad)

Verify from current docs that Maplerad issues cards to Nigerian businesses of this kind, and: auth,
create, fund, freeze, unfreeze, terminate, transactions, how to read the PAN and CVV, the webhook
signature, the 3-D Secure OTP event, decline reasons, fees, and sandbox. The PRD calls Maplerad the
top pick; if it is unavailable, report that and keep the interface adapter-ready (Sudo Africa and
Strowallet were the alternatives named).

## Build

- `POST /cards` (issuance fee about USD 2.50 in NGN at the current rate, plus optional first
  funding), `POST /cards/:id/fund` (NGN to USD with `getFxRate` and the spread), `PATCH /cards/:id/freeze`
  (and unfreeze), `GET /cards/:id/transactions`, `GET /cards/:id/sensitive` (PIN required, rate-limited,
  an audit row each time).
- Funding and fees use wallet `AVAILABLE` money only (decision D-01), through the standard flow.
- **PAN and CVV are never stored and never logged.** Fetch them from the vendor on demand and return them once.
- Webhook handler (`MAPLERAD`): authorisation and settlement events; forward the 3-D Secure OTP to the
  user through `emitToUser(card:otp)` and email (the OTP is never logged); count `consecutiveDeclines`
  on insufficient-balance declines and **freeze the card at 3**, then notify and alert.
- Alert Telegram when the issuer balance is low.

## Done when

Flag off, wrong tier and wrong surface behave; auto-freeze at 3 tested; PAN and CVV are absent from
the database and logs; handoff has the shapes.

## Integration facts (wave 0 and 1 are merged)

- Read "Rules for modules that sell things" in `docs/handoff/wallet.md`. Card creation, funding and fees spend `AVAILABLE` money only.
- Register `registerStatusResolver('CARD', ...)`. Use `emitToUser` for `card:otp` and `enqueueNotification` for the email; never log an OTP.
- Needs KYC Tier 2 (`requireKycTier(2)`) and the `virtualCards` flag (`requireFeature`).
