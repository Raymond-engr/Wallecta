# Project context: read this first if you are new

Everything a new model needs to know that is not obvious from the code. It records what the owner
decided in a 60-question discovery session, what was built since, and how the owner works.

## What Wallecta is

A Nigeria-first digital utility platform, in the family of BovaRefill: one NGN wallet that pays for
airtime and data, electricity, cable, betting top-ups and exam pins, international airtime, gift
cards (buy, and sell e-codes), travel eSIMs, flights, USD/NGN virtual cards and, on the main
website only, non-custodial crypto buy and sell. Nigerians come first; diaspora features are added
only where they cost no architecture.

- **People:** Raymond (RAYWEB) is the backend developer and the owner of this repo. A separate
  frontend developer builds the designs and has no access to this repo or the backend PRD. The
  business belongs to a client who is still finishing CAC registration and vendor accounts.
- **Surfaces:** `wallecta.com` (everything, including crypto) and `app.wallecta.com` (the store-safe
  companion, no crypto), from one Next.js codebase. A React Native app comes in phase 3 and is out of scope here.
- **Phases:** 1 = auth, KYC, NGN wallet, bills, gift cards, eSIMs, admin. 2 = virtual cards,
  flights, crypto. 3 = mobile app.
- **Admin:** yes. `/admin` in the same Next.js app, roles `SUPER_ADMIN`, `FINANCE_OPS`,
  `KYC_SUPPORT`, with its own fixed sidebar. The backend side is the `admin` area plus each module's admin routes.

## Product decisions (from the discovery session)

- One **NGN wallet**; USD services convert at checkout with an admin-set rate and spread.
- **Paystack only** for funding and bank payouts. Funding fees are passed to users. Withdrawals
  carry a flat NGN 50 fee. Automatic payouts up to NGN 200,000 (a setting), above that a manual queue.
- **Free P2P** by @username or email. **Saved beneficiaries** yes. **Recurring auto-pay: no.**
- **KYC tiers:** 0 email and phone verified, 1 NIN or BVN, 2 government ID and selfie liveness. Provider Prembly or Dojah.
- **6-digit transaction PIN** after email verification, 5 failures lock 30 minutes. **Email OTP** for
  withdrawals above NGN 50,000, crypto payouts and unknown devices. No authenticator apps.
- **No shared identity** across the owner's other platforms.
- **Vendors:** VTU.ng (bills, betting, exam pins, gift cards), Reloadly (international airtime),
  Fleexa (eSIM), Tiqwa (flights, domestic and international), Maplerad (cards), Yellow Card (crypto).
  Every vendor is behind a typed interface so it can be swapped by configuration.
- **Gift cards:** buy e-codes; sell e-codes automatically at a spread (tier A). Physical card
  photos and a manual desk are **deferred**. The seller chooses wallet (default) or direct bank payout.
- **eSIM:** compatibility notice before paying, QR code, one-tap copy of the activation details plus
  Apple's install link, and top-up.
- **Flights:** one-way and round trip, revalidate the fare before charging, passenger biodata (and
  passport for international), ticket PDF. Markup: flat NGN 4,000 per passenger domestic, 3% capped
  at NGN 25,000 international, both editable. Cancellations and changes are support tickets, never automatic refunds.
- **Cards:** one-time issuance fee, FX spread on funding, auto-freeze after 3 declines.
- **Crypto:** USDT (TRC-20, BEP-20, Solana), USDC (BEP-20, Polygon), BTC, SOL. Buy sends straight to
  the user's own wallet. Sell uses a 20-minute locked quote. Wallecta never holds crypto.
- **CAC feature flags** (`FEATURE_DEDICATED_VIRTUAL_ACCOUNTS`, `FEATURE_AUTO_BANK_PAYOUTS`,
  `FEATURE_VIRTUAL_CARDS`, `FEATURE_CRYPTO_RAMP`) let those parts stay off until approvals arrive.
- **Realtime** with WebSockets for balances and order status. **Telegram** alerts for ops (low vendor
  balance, failed webhooks, manual queues). **Receipts** as shareable PNG and PDF.
- Account deletion is mandatory for the app stores; the review demo account resets itself.

## What exists in the repo

Branches: `main` (old), `staging` (integration), `server` (work in progress). New work branches from `staging`.

| Area | State |
|---|---|
| `foundation` | Done. Clean PostgreSQL + Prisma 7 base, every model in `CONTRACTS.md` section 12, validated env, flags, logger, seed, CI. **The first migration is not created yet** (the owner runs it; see `PRISMA_POSTGRES_GUIDE.md`). |
| `platform-core` | Done. Errors, envelope, middleware (auth, PIN, rate limit, idempotency, gating), queues, sockets, provider interfaces with fake adapters, module registry with empty skeletons, webhook pipeline, app, server and worker. 287 unit tests pass; 72 integration tests need PostgreSQL and Redis. |
| Modules | **Not started.** Every module folder is an empty skeleton. Wallet, users, notifications and receipts export stub functions that throw "Not implemented". |
| Frontend | A separate repo area (`client/`) built from Figma. `client/RTK_QUERY_INTEGRATION_GUIDE.md` is the contract the frontend dev follows. A route-and-type contract file for the frontend is planned, starting with auth. |

## How the work is organised

- Many models work in parallel, one **area** each, following `ARCHITECTURE.md`, `CONTRACTS.md` and
  `DECISIONS.md`. Start with `tasks/README.md`, which lists the areas, their order and their briefs.
- Every area leaves `docs/handoff/<area>.md` (what exists) and `docs/continue/<area>.md` (what is left).
  `BACKEND_PROGRESS.md` is the master checklist and is edited only by the integrator.
- Output is a `git format-patch` file with Conventional Commit messages. The owner applies it with `git am --keep-cr`.
- The owner is on Windows with PowerShell and Git Bash, is new to PostgreSQL, Prisma, Redis and
  BullMQ (he knows MongoDB and Django), and prefers short, direct answers and copy-paste commands.
- The repo is **public**. Never commit secrets, the PRD files, or real vendor data.

## Reference repositories

- `drid-uniben/ubjsti-server` (staging): the owner's house style (Mongo and Agenda there; adapt, never copy those).
- `ab-tech-dev/dandelionz` (Django): wallet buckets and holds (`transactions/models.py`,
  `wallet_checkout.py`), webhook handling (`PaystackWebhookView`), sweepers (`tasks.py`), payouts
  (`users/services/payout_service.py`), Expo push (`users/notification_service.py`). Use it for the
  secure and complex parts only.
- `Raymond-engr/dandelionz_app`: RTK Query and SEO conventions for the frontend.

## Source documents (not in the repo; the owner has them)

`Wallecta_Backend_PRD.docx`, `Wallecta_Web_Frontend_PRD.docx`, `Wallecta_Mobile_App_PRD.docx`,
`Wallecta_DRAFT_Backlog_and_Research.docx`. If you need one and do not have it, ask the owner.
