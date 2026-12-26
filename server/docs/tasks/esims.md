# Task: esims (wave 2)

Area `esims`. Owns `src/modules/esims/**`, `prisma/schema/esims.prisma`, `src/providers/esims/`.

## Step 0

Read Fleexa's current developer docs (`fleexa.com.ng/developer`): auth, destinations, plans, order,
status, top-up, whether there are webhooks, the fields returned (ICCID, LPA string, SM-DP+ address,
activation code, QR image), refund rules, and rate limits. Confirm the vendor is NGN-billed. Write it down.

## Build

- `GET /esims/destinations`, `GET /esims/plans?country=GB` (cached, our price = vendor price plus the
  category markup from `getMarkup`), `POST /esims/purchase`, `GET /esims/orders/:id`, `POST /esims/orders/:id/topup`.
- Purchase needs Tier 1, PIN and an idempotency key, and follows the standard money flow. The
  response and order view return `iccid`, `lpaString`, `smdpAddress`, `activationCode`, `qrCodeUrl`
  and `appleUniversalInstallUrl` (`https://esimsetup.apple.com/esim_qrcode_provisioning?carddata=` plus
  the URL-encoded LPA string). These credentials install the eSIM: return them only to the owner.
- The plans response includes a compatibility notice field the frontend shows before payment. eSIMs
  cannot be refunded after provisioning; say so in the plan data.
- Status resolver for `ESIM`; webhook handler if the vendor has one; top-up is its own money flow.

## Done when

Success, failed and pending orders tested with the fake adapter; a pending order that later succeeds
delivers the credentials; handoff documents all shapes.

## Integration facts (wave 0 and 1 are merged)

- Read "Rules for modules that sell things" in `docs/handoff/wallet.md`. `getMarkup('esim')` already has a seeded placeholder.
- Register `registerStatusResolver('ESIM', ...)` and `registerReceiptSource('ESIM', ...)` (activation data only for the owner).
- Tier 1 and PIN are this module's gates (`requireKycTier(1)`, `requirePin`).
