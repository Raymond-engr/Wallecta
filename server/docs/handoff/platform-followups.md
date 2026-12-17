# Handoff: platform-followups

Status: complete (items 1 to 8 of `tasks/platform-followups.md` are done; see "Open questions" and "Requests")
Base commit: `ea79b9b` (`origin/staging`) · Last updated: 2026-12-16

## Purpose

Closes the gaps platform-core left in files the module briefs call frozen: idempotency behaviour (D-17), the reserved usernames (D-16), the pricing helper (D-25), the KYC storage provider (D-14), the typed stubs and pricing fields wave 1 codes against, two env vars, the public config route, and the CI and test-cleanup changes. Merge it before wave 1.

## Public interface

Paths are relative to `src`. Import from the folder or file named.

**`common/middleware`**

- `idempotent()`: behaviour changed (D-17). A `5xx` is no longer stored: the key row is deleted before the error is sent, so a retry with the same key runs the handler again. `2xx` and `4xx` are still stored (encrypted) and replayed with `Idempotent-Replayed: true`. A key still `IN_PROGRESS` after 60 seconds can be taken over by one retry (a conditional update on `id`, `status` and `updatedAt`; of two retries that both saw the stale key, one wins and the other answers `DUPLICATE_IDEMPOTENCY`). Every later write is conditional on the claim's `updatedAt`, so a slow original that finishes after a takeover can neither overwrite nor delete the new owner's claim. Throws: `IDEMPOTENCY_KEY_REQUIRED`, `DUPLICATE_IDEMPOTENCY`, `IDEMPOTENCY_KEY_REUSED`.

**`common/utils/idempotency.ts`**

- `getIdempotencyKey(req): string`: the validated `Idempotency-Key` header, for `reserveDebit` and `openCredit`. Throws `IDEMPOTENCY_KEY_REQUIRED` when missing or not a UUID. The middleware uses it too.

**`common/utils/reserved-usernames.ts`**

- `RESERVED_USERNAMES`: admin, support, wallecta, help, root, staff, system, security, billing, team, official.
- `isReservedUsername(name): boolean`: ignores case, surrounding spaces and one leading `@`; whole names only (`mysupport` is allowed).

**`common/utils/pricing.ts`** (D-25)

- `getFxRate(pair: 'USD_NGN' | 'GBP_NGN' | 'EUR_NGN'): Promise<{ value: Decimal; snapshot }>`. `value` is NGN per one unit with the spread added, `rate x (1 + spreadPercent / 100)`, rounded half up to 2 decimals. `snapshot` is `{ pair, rate, spreadPercent, effectiveRate, readAt }`, all strings.
- `getMarkup(category: string): Promise<{ value: Decimal; snapshot }>`. `category` is lowercase letters, digits and `_` (for example `esim`). `value` is the setting's number (NGN for FLAT, percentage points for PERCENT). `snapshot` is `{ category, type, value, cap | null, readAt }`.
- `applyMarkup(base: Decimal, snapshot): Decimal`: the markup in naira. FLAT gives `value`; PERCENT gives `base x value / 100`, rounded half up to 2 decimals; the cap, if any, is the most it can be. Pass it the snapshot from `getMarkup`.
- `fxSettingSchema`, `markupSettingSchema`, `fxSettingKey(pair)`, `markupSettingKey(category)`, `FX_PAIRS`, `clearPricingCache()` (tests). The admin module should reuse the two schemas to validate edits.
- Store `snapshot` as `pricingSnapshot` when the transaction is created. `readAt` is when the value was read from `SystemSetting`; a cached read keeps its original time.
- Reads are cached 60 seconds per key. A missing or malformed setting throws `INTERNAL_ERROR` ("Pricing is temporarily unavailable"), is never cached, and is logged with the key and the rule, never the value. There is no fallback: charging a guessed rate loses money.

**`providers/storage`** (D-14; import from `providers/storage`, the `providers/index.ts` barrel was not touched)

- `type StorageProvider = { save(key, buffer), getAccessUrl(key), delete(key), read(key) }`. `read` is an addition to CONTRACTS (see Decisions).
- `getStorageProvider(context?)`: the shared in-memory store in fake mode and for review sandbox accounts; the encrypted local adapter in live mode (throws `INTERNAL_ERROR` if `KYC_STORAGE_DIR` or `KYC_STORAGE_KEY` is missing).
- `createLocalStorage({ dir, encryptionKey })`, `createMemoryStorage()`, `fakeStorage`, `assertSafeStorageDir(dir)`.
- Keys are relative paths of safe segments, for example `kyc/<userId>/<verificationId>/selfie.jpg`. `..`, a leading slash, a backslash, an empty or dot-leading segment and anything over 200 characters throw `INTERNAL_ERROR` on every method. `read` and `getAccessUrl` throw `NOT_FOUND` for a missing object; `delete` of a missing key is a no-op.
- Local file format: `<dir>/<key>.enc` = `WLK1 | iv(12) | tag(16) | ciphertext`, AES-256-GCM with the storage key as AAD, so a file copied to another key fails to decrypt. Files are `0600`, folders `0700`, writes are temp file plus rename. A wrong key, an edited file and a truncated file all throw the same `INTERNAL_ERROR` ("Stored file is not readable").

**`modules/wallet`** (typed stubs, throw `Not implemented: wallet.<name>`)

- `beginProviderCall(transactionId: string): Promise<boolean>`: PENDING to PROCESSING; true only for the caller that won the conditional update.
- `requestBankPayout(args: BankPayoutRequest): Promise<Transaction>`; `BankPayoutRequest = { userId, amount: Decimal, bank: { bankCode, accountNumber, accountName }, source: 'USER' | 'GIFTCARD' | 'CRYPTO', reference?, idempotencyKey? }`.
- `NewTransaction` gains `idempotencyKey?`, `cost?: Decimal`, `pricingSnapshot?: Prisma.InputJsonObject`.
- `ProviderOutcome` (`providers/types.ts`): the `success` case gains `costNgn?: Decimal`.

**`modules/support`**: `createTicket(userId, { type: SupportTicketType, message, transactionId?, flightBookingId? }): Promise<SupportTicket>`, type `NewTicket`. **`modules/receipts`**: `renderReceiptPdf(userId, reference): Promise<Buffer>`. Both are stubs.

**`tests/helpers`**

- `truncateAll()` and `deleteUsers(ids)` (see Rules). `pay-app.ts` holds the money-like test route behind `idempotent()` (`pay`, `payApp`, `sendPay`, `signedInUser`, `errorCode`) that both idempotency test files share.

## HTTP endpoints

| Method and path | Middleware | Request | Response `data` | Error codes |
|---|---|---|---|---|
| `GET /api/v1/config` | none (public) | none | `{ features: { dedicatedVirtualAccounts: boolean, autoBankPayouts: boolean, virtualCards: boolean, cryptoRamp: boolean }, limits: { tier0DailyNgn: string, minAirtimeNgn: string } }` | none expected; a malformed setting falls back to its default |

Headers: `Cache-Control: public, max-age=60` (every other API route stays `no-store`) and a weak `ETag`, so a revalidation with `If-None-Match` returns `304`. Money is a decimal string with 2 decimals. Only Tier 0 is returned, not the other tiers. No user data. Lives in `modules/admin` as `routes: [{ path: '/config' }]` beside the existing `adminRoutes`.

## Data

No schema or migration change. `prisma/seed.ts` additions:

| Key | Value | When |
|---|---|---|
| `bills.minAirtimeNgn` | `"50.00"` | always (confirm the number, see Open questions) |
| `pricing.fx.USD_NGN` / `GBP_NGN` / `EUR_NGN` | `{ rate: "1500.00" / "2000.00" / "1700.00", spreadPercent: "2.00" }` | PLACEHOLDERS, never created in production |
| `pricing.markups.esim` | `{ type: "PERCENT", value: "15.00", cap: "5000.00" }` | PLACEHOLDER, never created in production |

In production the pricing helper therefore fails closed until an admin sets the real values.

## Queues, jobs, events, webhooks

None.

## Config

- `KYC_STORAGE_DIR`: absolute path, must not sit in a folder named `public`, `www`, `html`, `static` or `htdocs`. Required when `PROVIDERS_MODE=live`.
- `KYC_STORAGE_KEY`: 32 bytes, base64. Required when live. Must differ from `ENCRYPTION_KEY` and `BLIND_INDEX_KEY`.
- `VTU_BASE_URL` (http or https URL, no default) and `VTU_WEBHOOK_SECRET`: required when live. CONTRACTS section 3 already listed them with `VTU_SECRET_KEY`.
- All four are in `.env.example`; blank values count as not set.

## Rules that must not be broken

- A handler behind `idempotent()` may run twice for one key (after a `5xx`, or after a takeover). Money safety rests on the `Transaction` row carrying the client's key (`getIdempotencyKey(req)` into `reserveDebit` or `openCredit`), never on the middleware alone.
- Never call `getFxRate` or `getMarkup` and then compute with a different number than the snapshot you store. Use `applyMarkup(base, snapshot)` so the amount charged matches the record.
- Never serve a storage object without a role check and an audit row. `read()` returns decrypted bytes.
- Storage keys are made by the backend, never taken from a request.
- `truncateAll()` wipes every table. It is safe only because vitest runs files one at a time (`fileParallelism: false`) and refuses to run unless `NODE_ENV=test` and the database name contains "test". Do not turn file parallelism on.
- A flag added to `config/features.ts` is not public until it is added to `config.service.ts`.

## Decisions

- **FX `value` includes the spread** (customer pays more). Every USD service in phase 1 and 2 charges the customer, so one ready number avoids each module re-deriving it. The snapshot keeps `rate` and `spreadPercent` for the other side of a trade.
- **`applyMarkup` was added** beyond the brief, so cap and rounding are identical in every module.
- **Pricing placeholders are not seeded in production** (fail closed). The existing seed creates real defaults in every environment; these are guesses, so they follow the sample gift card rates instead.
- **Settings JSON uses decimal strings** (D-06). A JSON number is rejected as malformed. `spreadPercent` is percent (2 means 2%); a PERCENT markup `value` is percentage points (15 means 15%).
- **`read()` added to `StorageProvider`.** CONTRACTS lists `save`, `getAccessUrl`, `delete`. Without `read` the local adapter's files could never be streamed back to an authorised admin. For the local and memory adapters `getAccessUrl` returns an opaque `local://<key>` or `memory://<key>` reference (and `NOT_FOUND` if the object is missing), because there is no URL a browser could open.
- **Storage is in-memory in fake mode.** Same rule as every other provider; a live dev setup uses the local adapter by setting the two env vars and `PROVIDERS_MODE=live`.
- **`VTU_*` "when live and bills are used":** bills are part of phase 1, so both variables are required whenever `PROVIDERS_MODE=live`.
- **Only 5xx is released.** `4xx` including `402 INSUFFICIENT_FUNDS` stays stored, because the same request with the same key would fail the same way. A non-JSON `5xx` (for example `res.status(500).send(...)`) is not captured; the key then waits for the 60-second takeover.
- **`deleteUsers(ids)` keeps its signature** so no call site changed, but it now truncates the whole test database when `ids` is not empty.
- **Ownership reading.** The brief's ownership line says stubs in `src/modules/*/index.ts`. The stubs live in `wallet.service.ts`, `wallet.types.ts`, `receipts.service.ts` and a new `support.service.ts`, so those were edited, as was `providers/types.ts` for `costNgn`. `registry.test.ts` got one line for the new `/config` route.

## Verified / not verified

Ran in a sandbox with PostgreSQL 16 and Redis 7 installed from apt (CI uses Postgres 17), `TEST_DATABASE_URL` and `TEST_REDIS_URL` set, so integration tests ran and none were skipped:

- `npm run typecheck`, `npm run lint`, `npm run lint:selftest` (28/28), `npm run build`: pass.
- `npm test`: 47 files, 498 tests pass (the base had 359 on the same setup).
- The new idempotency guard was checked by mutation: removing the `updatedAt` condition on the store makes the "original cannot overwrite the new answer" test fail.
- The seed was run twice on a throwaway database (idempotent) and once with `NODE_ENV=production` (no pricing rows; `getFxRate` then throws `INTERNAL_ERROR`). The seeded rows were read back through the real `getFxRate` and `getMarkup`.

Not verified:

- **`prisma migrate deploy` (the new CI step) was not run.** The sandbox cannot download the Prisma schema engine (`binaries.prisma.sh` is blocked). The test database was built by applying `prisma/migrations/20261215103743_foundation_init/migration.sql` with `psql`, which is the same SQL minus the `_prisma_migrations` bookkeeping. The first CI run is the check.
- The sandbox runs Node 22; `.nvmrc` and `engines` say 24. Everything passed on 22.
- `GET /api/v1/config` caching was tested with `supertest` only, not behind a CDN or proxy.

## Requests

1. `docs/handoff/platform-core.md`: the `idempotent()` bullet ("Every response is stored, errors and 5xx included") and its open question about replaying 5xx are superseded by D-17 above.
2. `docs/continue/platform-core.md`, Gotchas: "Never add a global TRUNCATE: test files run in parallel" is no longer true. `vitest.config.ts` runs files one at a time and `truncateAll()` exists.
3. `docs/CONTRACTS.md`: add `read(key)` to `StorageProvider`; document `getFxRate`, `getMarkup`, `applyMarkup` and the setting shapes; add the `bills.minAirtimeNgn` setting; add `GET /api/v1/config`.
4. `docs/DEPLOYMENT.md`: back up `KYC_STORAGE_KEY` with `ENCRYPTION_KEY` (without it the files cannot be read); say that the seed does not create pricing in production, so `pricing.fx.*` and `pricing.markups.*` must be set in the admin before launch.
5. `docs/tasks/README.md`, State paragraph: says tests run with `db push` until the first migration; the migration exists.
6. Frontend contract file: copy the `GET /config` shape from the endpoint table.
7. Optional: re-export `getStorageProvider` and `StorageProvider` from `providers/index.ts` if modules should import them from the barrel.

## Open questions

1. FX direction: is "spread added" right for every USD flow? Gift card sell and crypto sell pay the customer, so they probably want `rate x (1 - spreadPercent / 100)`, which they can compute from the snapshot. Confirm, or ask for a `direction` argument.
2. Fail closed in production for pricing: confirm that an unset rate should block purchases, rather than ship placeholders.
3. Minimum airtime of NGN 50 is unverified against the vendor. The bills task should confirm it and the setting can be edited in admin.
4. D-11 still open: is the Tier 0 NGN 50,000 per day or lifetime? `GET /config` calls it `tier0DailyNgn` and takes the number as it is.

## File map

- `common/middleware/idempotency.middleware.ts`: D-17 claim, takeover, store, release.
- `common/utils/idempotency.ts`: `getIdempotencyKey`.
- `common/utils/reserved-usernames.ts`: list and `isReservedUsername`.
- `common/utils/pricing.ts`: `getFxRate`, `getMarkup`, `applyMarkup`, schemas, cache.
- `providers/storage/types.ts`, `keys.ts`, `local.ts`, `memory.ts`, `index.ts`: the storage provider.
- `providers/types.ts`: `costNgn` on the success outcome.
- `modules/wallet/wallet.types.ts`, `wallet.service.ts`, `index.ts`: new stubs and `NewTransaction` fields.
- `modules/support/support.service.ts`, `index.ts`: `createTicket` stub. `modules/receipts/receipts.service.ts`, `index.ts`: `renderReceiptPdf` stub.
- `modules/admin/config.service.ts`, `config.controller.ts`, `config.routes.ts`, `index.ts`: the public config route.
- `config/env.schema.ts`, `.env.example`: four env vars.
- `prisma/seed.ts`: the settings above.
- `../.github/workflows/server-ci.yml`: `migrate deploy` only.
- `tests/helpers/factories.ts` (`truncateAll`, `deleteUsers`), `tests/helpers/pay-app.ts`: test support.
- Tests: `common/utils/__tests__/{idempotency,pricing,reserved-usernames}.test.ts`, `config/__tests__/env.{storage,vtu}.test.ts` and `env.test.ts`, `modules/__tests__/followup-stubs.test.ts` and `registry.test.ts`, `modules/admin/__tests__/config.test.ts`, `providers/storage/__tests__/storage.test.ts`, `tests/integration/{idempotency,idempotency-retries,config,cleanup}.test.ts`, `tests/unit/truncate-guard.test.ts`.
