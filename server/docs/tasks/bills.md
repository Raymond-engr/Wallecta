# Task: bills (wave 2)

Area `bills`: airtime, data, electricity, cable, betting top-ups, exam pins (VTU.ng) and international
airtime (Reloadly). Owns `src/modules/bills/**`, `prisma/schema/bills.prisma`, `src/providers/bills/`.

## Step 0: VTU.ng (verify; read on 2026-12-09, may have changed)

VTU.ng's current developer docs described a v1 API: base `https://api.vtu.ng/v1` (sandbox
`https://sandbox.vtu.ng/v1`), `Authorization: Bearer <secret key>`, an `Idempotency-Key` header on
every write (a UUID, bound to the first request), purchases that answer `201` with status
`processing`, final status by signed webhook (`X-VTU-Signature-256: sha256=<HMAC-SHA256 of the raw
body with the webhook secret>`) or by `GET /v1/transactions/{reference or idempotency key}`, no polling
faster than every 10 seconds, tokens and PINs only on that GET (never in the webhook), a discount rate
per service (that discount is our margin), a sandbox that does not keep transactions (so a status
lookup answers 404), and a pause on keys that cause many `4xx` (validate locally first). Confirm all of
this, plus Reloadly's OAuth and FX behaviour, and write it in the handoff.

## Build

- `GET /bills/catalog` (services, plans, minimums; cached), `POST /bills/verify` (meter, smartcard,
  betting id, phone; rate-limited; returns the holder name and a short-lived `verificationToken` bound
  to the user, service and identifier, kept in Redis for 10 minutes), `POST /bills/pay`.
- `pay` needs the PIN, an idempotency key and, for electricity, cable and betting, a valid
  `verificationToken`. Airtime and data need Tier 0; everything else Tier 1 (`requireKycTier`).
  `useBonus: true` only for airtime, data, electricity and cable.
- Flow exactly as `ARCHITECTURE.md` section 7: `reserveDebit` with the user's key, `beginProviderCall`,
  call VTU.ng with the transaction id as its idempotency key, `settleTransaction`. Unknown results are `PROCESSING`.
  Register a status resolver for `BILLS` that looks the order up by reference or key; a `404` with no
  provider reference after 30 minutes is a definite "never created".
- Webhook handler for provider `VTUNG` (ignore references that belong to gift cards), idempotent.
- `BillOrder` keeps the token or pin encrypted. The user pays the face value; `costNgn` is what VTU.ng actually
  charged after its discount, and `profitSpreadNgn` is the difference. Store the discount rate used in `pricingSnapshot`.
- International airtime via Reloadly: live FX from `getFxRate` plus spread, same flow.
- Job: poll the vendor wallet balance and alert Telegram below the configured threshold.

## Done when

Fake adapter covers success, failed, pending, a timeout, and a duplicate webhook; every error code is
tested; the handoff lists service codes, shapes and what the sandbox could and could not prove.

## Integration facts (wave 0 and 1 are merged)

- Money: read "Rules for modules that sell things" in `docs/handoff/wallet.md`. Register `registerStatusResolver('BILLS', ...)` and
  `registerReceiptSource('BILLS', ...)` at import time; the receipt source decrypts the utility token or pin for the owner only.
- The wallet cannot tell airtime from electricity (both `BILLS`): **this module** must refuse Tier 0 for everything except airtime and data.
- Prices: `getMarkup('bills')` needs a `pricing.markups.bills` row; the minimum airtime is the `bills.minAirtimeNgn` setting (default NGN 50, unverified against VTU.ng).
- Notify with `enqueueNotification` and `NOTIFICATION_TYPES`; add env names `VTU_BASE_URL` and `VTU_WEBHOOK_SECRET` through a shared commit if they are not in `env.schema.ts`.
- Frontend: put the exact request and response tables in your handoff.
