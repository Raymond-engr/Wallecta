# Tasks: start here

Every area of the backend has one brief in this folder. A model takes **one** brief, does it, and
hands over. This file is the map and the rules that apply to every brief.

## State (2026-12-24)

**Done and merged:** `foundation`, `platform-core`, `platform-followups`, `wallet`, `identity`, `comms`.
The first migration exists and CI applies it with `prisma migrate deploy`.

**Not started:** `integration-cleanup`, `bills`, `kyc`, `esims`, `giftcards`, `flights`, `cards`, `crypto`, `admin`.

**Integrator work** (contracts for the frontend, doc sync, owner decisions) is tracked in
[`../continue/contract-sync.md`](../continue/contract-sync.md).

## Order and parallelism

| Wave | Brief | Area | Depends on | Runs beside |
|---|---|---|---|---|
| 0 | [`platform-followups.md`](platform-followups.md) | `platform-followups` | nothing | wallet, identity (start together; merge this first) |
| 1 | [`wallet.md`](wallet.md) | `wallet` | followups | identity, comms |
| 1 | [`identity.md`](identity.md) | `identity` (auth and users) | followups | wallet, comms |
| 1 | [`comms.md`](comms.md) | `comms` (notifications, receipts, support) | followups | wallet, identity |
| 1.5 | [`integration-cleanup.md`](integration-cleanup.md) | `integration-cleanup` | wave 1 merged | bills, kyc, esims, giftcards |
| 2 | [`bills.md`](bills.md) | `bills` | wallet | kyc, esims |
| 2 | [`kyc.md`](kyc.md) | `kyc` | identity | bills, esims |
| 2 | [`esims.md`](esims.md) | `esims` | wallet | bills, kyc |
| 2 | [`giftcards.md`](giftcards.md) | `giftcards` | wallet | bills, kyc, esims |
| 3 | [`flights.md`](flights.md) | `flights` | wallet, comms | cards, crypto |
| 3 | [`cards.md`](cards.md) | `cards` | wallet, kyc | flights, crypto |
| 3 | [`crypto.md`](crypto.md) | `crypto` | wallet, kyc | flights, cards |
| 4 | [`admin.md`](admin.md) | `admin` | all modules' handoffs | |

Phase 1 of the product is waves 0 to 2 plus admin; phase 2 is flights, cards and crypto. Wave 1 can
start together because the wallet interface is already frozen in `CONTRACTS.md` section 8
(platform-core ships it as stubs). Code against the stubs; the integrator runs everything together after merging.

## What waves 0 and 1 give you (all real now)

- **Wallet** (`modules/wallet`): `reserveDebit`, `beginProviderCall`, `settleTransaction`, `openCredit`, `creditNow`,
  `debitNow`, `refundTransaction`, `transferP2P`, `requestBankPayout`, `getTransactionByReference`,
  `registerStatusResolver`, `getWithdrawalFee`, `notifyWalletChange`. Read the "Rules for modules that
  sell things" in `docs/handoff/wallet.md` before you write a purchase flow.
- **Receipts:** `registerReceiptSource(category, fn)` at module load; decrypt your own secrets there, only for the owner.
- **Notifications:** `enqueueNotification` with `NOTIFICATION_TYPES`; never put codes, tokens or PINs in a payload.
- **Pricing:** `getFxRate`, `getMarkup`, `applyMarkup` (they throw in production until `pricing.*` settings exist). Store the snapshot.
- **Storage:** `getStorageProvider()` (encrypted local adapter and an in-memory one), with `read(key)`.
- **Identity:** `getUserContact`, `findUserByHandle`, `setKycTier`, the PIN and OTP middleware, `x-device-id`.
- **Support:** `createTicket`. **Config:** public `GET /config`.
- Tests: integration tests run against PostgreSQL and Redis (`docker compose up -d`); `deleteUsers()` truncates the
  whole test database, so create what a test needs inside that test.

## Rules for every brief

1. **Read first:** `AGENTS.md`, `ARCHITECTURE.md`, `docs/CONTRACTS.md`, `docs/DECISIONS.md`,
   `docs/PROJECT_CONTEXT.md`, `docs/handoff/platform-core.md` (how to add a route, job, webhook
   handler and test), then your brief, then the handoffs of the areas you depend on. Do not read
   other modules' source; read their handoff and `index.ts`.
2. **Branch** from `staging`: `area/<name>`. Own only the paths in your brief. Anything else goes
   under "Requests" in your handoff, or a separate `chore(server/shared): ...` commit if you are blocked.
3. **Vendors, step 0.** Before writing an adapter, read the vendor's current documentation and
   write down in your handoff: base URLs, auth, request and response shapes, status values, webhook
   signature scheme, sandbox behaviour, rate limits. Vendor names, env vars and endpoints in
   `CONTRACTS.md` and the PRD are **unverified**. Do not trust a vendor claim from memory. If a
   capability the PRD relies on does not exist, stop that part, say so in your handoff, and build the rest.
4. **Fake adapter first.** Every flow works end to end with `PROVIDERS_MODE=fake` (success, failed
   and pending), then the real adapter is added. No real vendor keys exist yet.
5. **Money:** follow `ARCHITECTURE.md` sections 6 to 8 exactly. Use only the wallet interface. Every
   vendor money flow passes `cost`, `profitSpread` and a `pricingSnapshot` (from the pricing helper) to the wallet when
   it creates the transaction, and the real `costNgn` in the success outcome.
6. **Tests:** typecheck, lint, unit and integration tests. Integration tests need PostgreSQL and
   Redis (`docker compose up -d`); say which ran. Where the Prisma engine host is blocked,
   `PRISMA_SCHEMA_ENGINE_BINARY=/bin/true` lets `generate` and `validate` run.
7. **Contract for the frontend:** the frontend dev works from request and response shapes. Put
   every endpoint's exact shapes and error codes in your handoff table; the integrator copies them
   into the frontend contract file.
8. **Before you stop**, finished or not: write `docs/handoff/<area>.md` and `docs/continue/<area>.md`
   from the templates, update them after each sub-task, and do not edit `BACKEND_PROGRESS.md`.
9. **Deliver** `git format-patch origin/staging..HEAD --stdout > <area>.patch` with Conventional
   Commit messages. The owner applies it with `git am --keep-cr`.
10. **The repo is public.** No secrets, no real vendor data, no PRD files.

## If you are a fresh model taking over

Read the area's `docs/continue/<area>.md` first; it says what is left. Then its handoff. Then the
brief for the rules that do not change.
