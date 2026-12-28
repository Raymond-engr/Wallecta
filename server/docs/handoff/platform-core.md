# Handoff: platform-core

Status: complete (every item of `tasks/B-platform-core.md` is done; see "Open questions" and "Requests" for what needs a decision elsewhere)
Base commit: `35fb411` (`origin/server`, the foundation work) · Last updated: 2026-12-12

`foundation.patch` was not handed over, but its content is on `origin/server` as `35fb411`, so this patch is `origin/server..HEAD` and applies directly on top of it (`git am --keep-cr`). `main` does not contain `server/AGENTS.md` or the task files; they are on `origin/server`. The first version of this work was built against a throwaway stand-in for foundation and then reconciled against the real one (the only code change was the column name `responseBodyEncrypted`). Nothing in this patch touches `package.json`, `package-lock.json`, `tsconfig*.json`, `eslint.config.mjs`, `vitest.config.ts`, `.env.example`, `prisma/` or `src/config/`.

## Purpose

Everything every module builds on: the error and response shapes, the middleware chain, the shared utilities, the vendor-adapter layer with fake adapters, the queue and socket helpers, the webhooks module, typed stubs for the cross-module APIs, a skeleton for all 15 modules, and the `app.ts`, `server.ts` and `worker.ts` entrypoints.

## Public interface

Import paths are relative to `src`. Module agents import from the folder (its `index.ts`), never from a file inside it.

**`common/errors`**

- `new AppError(code, message?, details?: FieldError[], data?: Record<string, unknown>)`: status and default message come from `ERROR_CODES`. `data` is new (additive) and is returned as `error.data`.
- `isAppError(e)`, `ERROR_CODES`, `ErrorCode`, `FieldError`, `zodToDetails(zodError)`.

**`common/utils`** (one file each; import the file)

- `response.ts`: `sendSuccess(res, { message, data?, meta?, status? })`. `data` defaults to `{}`. Never put a `Decimal` in `data`; use `toMoneyString`.
- `money.ts`: `moneySchema` (decimal string, at most 2 dp, greater than 0, outputs `Prisma.Decimal`, rejects JSON numbers), `cryptoAmountSchema` (8 dp), `toMoneyString(value: Decimal | string, dp = 2)` (rounds half up, never prints `-0.00`).
- `crypto.ts`: `encrypt(text, aad?)` and `decrypt(payload, aad?)` (AES-256-GCM, `v1.<iv>.<tag>.<ciphertext>`; wrong key, edit or wrong `aad` throws INTERNAL_ERROR), `sha256`, `keyedHash(domain, value)`, `blindIndex(value)` (trimmed, lower-cased), `safeEqual(a, b)` (constant time, any lengths).
- `reference.ts`: `newReference(now?)` gives `WLT-YYYYMMDD-XXXXXX` using the Africa/Lagos date.
- `pagination.ts`: `paginationSchema` (page default 1, limit default 20, clamped to 100), `pageArgs(q)` gives `{ skip, take }`, `pageMeta(q, total)`.
- `phone.ts`: `phoneSchema` accepts `0803...`, `803...`, `234803...`, `+234803...` and outputs `+234803...`. Nigerian mobile numbers only.
- `jwt.ts`: `signAccessToken({ sub, role, sid })`, `verifyAccessToken(token)` (HS256 pinned, issuer checked; throws UNAUTHORIZED for anything wrong).
- `otp.ts`: `issueOtp(userId, purpose)` returns the plain 6-digit code for the caller to deliver (throws RATE_LIMITED with `data.retryAfterSeconds` inside 60 s); `assertOtp(userId, purpose, code)` throws OTP_INVALID with `data.remainingAttempts`. `OtpPurpose` is `VERIFY_EMAIL | PASSWORD_RESET | LOGIN_DEVICE | WITHDRAWAL | CRYPTO_PAYOUT`.
- `audit.ts`: `writeAudit(tx, { actorId, action, entityType, entityId, reason, before?, after?, ip? })`. A blank reason throws VALIDATION_ERROR.
- `settings.ts`: `getSetting(key, zodSchema, fallback)` (fallback on missing or malformed; 10 s cache), `clearSettingsCache()`.
- `telegram.ts`: `alertOps(title, lines, dedupeKey?)`. Never throws. With a key, once per 5 minutes. Lines must carry no secrets or personal data.
- `auth-context.ts`: `authenticateAccessToken(token)` returns `AuthContext` (the rules of `requireAuth`).
- `origins.ts`: `allowedOrigins()`, `isAllowedOrigin(o)`, `normalizeOrigin(o)`.
- `security-config.ts`: `corsOptions`, `helmetOptions`, `cookieOptions({ maxAgeMs, path? })` (HttpOnly, Secure outside development and test, SameSite=Lax, `COOKIE_DOMAIN` when set). The auth module uses `cookieOptions` for the refresh cookie.
- `not-implemented.ts`: `notImplemented(name)` rejects with INTERNAL_ERROR "Not implemented: name".
- `shutdown.ts`: `onShutdown(label, close)`, used by the entrypoints only.

**`common/middleware`**: `requestId`, `requestLogger`, `rateLimit({ name, limit, windowSec, by })`, `requireAuth`, `requireMainWeb`, `requireFeature(name)`, `requireRole(...roles)`, `requireKycTier(1 | 2)`, `validate({ body?, query?, params? })`, `getValidated(req, schemas)`, `requirePin`, `idempotent()`, `notFound`, `errorHandler`, `toAppError`. Behaviour and errors are in "Rules that must not be broken".

**`common/types`**: `AppModule`, `AuthContext`, `AppSurface`. `express.ts` adds `req.requestId`, `req.auth`, `req.validated`.

**`queues`**: `QUEUES`, `JOBS`, `enqueue(queue, job, data, opts?)`, `scheduleRecurring(queue, id, repeat, { name, data? })`, `createWorker(queue, handlers, { concurrency? })`, `getQueue(name)`, `enqueueNotification(input, opts?)`, `closeQueues()`. `enqueue` throws INTERNAL_ERROR for a `jobId` with `:` and for a payload holding a key such as `password`, `pin`, `otp`, `token`, `secret`, `cvv`, `pan`, `nin`, `bvn`, `authorization` or `cookie`. `queues/platform.jobs.ts` (not in the barrel) holds the platform cleanup job.

**`sockets`**: `initSockets(httpServer)`, `emitToUser(userId, event, payload)` (works in the API and, through the Redis emitter, in the worker; best effort, never throws), `closeSockets()`, `SocketEvent`.

**`providers`**: `getPaymentsProvider`, `getKycProvider`, `getBillsProvider`, `getGiftCardsProvider`, `getEsimsProvider`, `getFlightsProvider`, `getCardsProvider`, `getCryptoProvider`, `getPushProvider`, `getEmailProvider`; each takes `{ sandbox?: boolean }`. Also `fakePayments`, `fakeKyc`, `fakeBills`, `fakeGiftCards`, `fakeEsims`, `fakeFlights`, `fakeCards`, `fakeCrypto`, `fakePush`, `fakeEmail`, `createVendorClient`, `toOutcomeFromError`, `FakeControl`, and the types `ProviderOutcome`, `ProviderContext`, `VendorBalance`. Only email has a real adapter (`createSmtpEmailProvider`). Paid calls return a `ProviderOutcome`. Lookups throw `AppError` (PROVIDER_REJECTED for a vendor "no", PROVIDER_UNAVAILABLE otherwise).

**`templates`**: `renderEmail({ title, preheader?, paragraphs, code?, button?, footerNote? })` returns `{ html, text }`. Every value is escaped; only http(s) button URLs are kept.

**`modules/wallet`** (stubs, CONTRACTS section 8): `createWallet`, `getBalances`, `reserveDebit`, `openCredit`, `settleTransaction`, `creditNow`, `debitNow`, `refundTransaction`, `transferP2P`, `getTransaction`, `listTransactions`, `registerStatusResolver`; types `NewTransaction`, `Balances`, `TransactionFilters`, `ProviderOutcome`. **`modules/users`**: `findUserByHandle`, `getUserContact`, `setKycTier`; types `UserHandle`, `UserContact`. **`modules/notifications`**: `registerPushToken`, `deactivatePushToken`; type `PushPlatform`. **`modules/receipts`**: `getReceipt`, type `Receipt`. Every stub rejects with INTERNAL_ERROR "Not implemented: <name>" (`registerStatusResolver` throws at once, since it returns void). The owning agent replaces the bodies and keeps the signatures.

**`modules/webhooks`**: `registerWebhookVerifier(provider, verifier)`, `setWebhookHandlerSource(fn)`, `webhookIngressRouter`, `webhooksModule`, type `WebhookVerifier`.

## HTTP endpoints

| Method and path                | Middleware                            | Request                                  | Response `data`                   | Error codes                                                                                                                                   |
| ------------------------------ | ------------------------------------- | ---------------------------------------- | --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /health`                  | none                                  | none                                     | `{ status: "ok", uptimeSeconds }` | INTERNAL_ERROR with `details: [{ field: "database" or "redis", message: "down" }]`                                                            |
| `POST /api/webhooks/:provider` | `express.raw` (128 kb), no rate limit | raw vendor body, vendor signature header | `{ duplicate: boolean }`          | UNAUTHORIZED (bad signature, or provider has no verifier yet), VALIDATION_ERROR (not JSON, unrecognised, empty), NOT_FOUND (unknown provider) |

Providers in the path: `paystack`, `vtung`, `fleexa`, `tiqwa`, `maplerad`, `yellowcard`. Every other route comes from the modules. All of `/api/v1` has a global limit of 600 requests per minute per IP. `/api/v1/admin/*` routes from `adminRoutes` pass `requireAuth` and `requireRole('SUPER_ADMIN', 'FINANCE_OPS', 'KYC_SUPPORT')` first.

## Data

No schema or migration change. The code relies on these Prisma models and fields, and all of them exist in foundation's schema:

- `User`: `id`, `role`, `kycTier`, `isReviewSandbox`, `isSuspended`, `deletedAt`, `pinHash`, `pinFailedAttempts` (Int, default 0), `pinLockedUntil` (DateTime?).
- `IdempotencyKey`: `userId`, `key`, `route`, `requestHash`, `status` (`IN_PROGRESS | COMPLETED`), `responseStatus` (Int?), `responseBodyEncrypted` (String?, holds ciphertext), `expiresAt`; unique on `(userId, key)` (Prisma name `userId_key`).
- `WebhookEvent`: `provider`, `eventId`, `eventType`, `payload` (Json), `status` (`RECEIVED | PROCESSED | IGNORED | FAILED`), `attempts`, `lastError`, `processedAt`, `updatedAt`; unique on `(provider, eventId)`.
- `AuditLog`: `actorId`, `action`, `entityType`, `entityId`, `reason`, `before`, `after`, `ip`.
- `SystemSetting`: `key`, `value` (Json).
- Enums: `Role`, `IdempotencyStatus`, `WebhookProvider`, `WebhookStatus`, `TransactionCategory`, `TransactionStatus`.

Redis keys: `session:<sid>` (read only; auth writes it), `otp:code|attempts|cooldown:<purpose>:<userId>`, `rl:<bucket>:*`, `alert:dedupe:<key>`, BullMQ keys.

## Queues, jobs, events, webhooks

- Enqueues: `webhooks:process { webhookEventId }` with job id `webhook-<id>-a0`; `notifications:send` with a `PIN_LOCKED` notification (`NotificationInput`) when a PIN locks.
- Processes: `webhooks:process`, `webhooks:sweep` (recurring every 2 minutes), `maintenance:cleanup` (daily 03:00 Africa/Lagos, deletes expired `IdempotencyKey` rows). `webhooks:sweep` is new and additive to CONTRACTS section 10.
- `createWorker` keeps one worker per queue per process and merges handlers from later calls, so `maintenance` can serve `cleanup` (platform) and `reset-review-sandbox` (users). A second, different handler for the same job name throws. A job with no handler fails once without retries.
- The `notifications` module must process `notifications:send`.
- Socket events: `wallet:updated`, `transaction:updated`, `notification:new`, `card:otp` (rooms are `user:<userId>`).
- Webhooks: `ingestWebhook` verifies the signature over the raw bytes, inserts the event once, queues it and answers 200. The processor hands the event to every `AppModule.webhooks` entry for that provider. All `handled` or `ignored` ends in `PROCESSED` or `IGNORED`. A throw sets `FAILED`, records `lastError`, and BullMQ retries (5 attempts, exponential). After 3 attempts `alertOps` is called. The sweeper re-queues `RECEIVED` or `FAILED` events: after 5 quiet minutes while they have fewer than 5 attempts, then once an hour, until the event is 72 hours old.

## Config

Read through `config/env` and `config/features` only: `NODE_ENV`, `LOG_LEVEL`, `WEB_MAIN_ORIGIN`, `CORS_ORIGINS`, `COOKIE_DOMAIN`, `JWT_ACCESS_SECRET`, `ACCESS_TOKEN_TTL_SECONDS`, `ENCRYPTION_KEY`, `BLIND_INDEX_KEY` (both base64, 32 bytes), `PROVIDERS_MODE`, `PAYSTACK_SECRET_KEY` (webhook signature), `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`, `PORT`, `DATABASE_URL`, `REDIS_URL`, and the four `features` flags `dedicatedVirtualAccounts`, `autoBankPayouts`, `virtualCards`, `cryptoRamp`. Shared clients used: `prisma`, `Tx`, `disconnectPrisma`, `redis`, `createRedisConnection`, `disconnectRedis`, `logger`.

## Rules that must not be broken

Order on a money route: `rateLimit` then `requireAuth` then `requireMainWeb` (crypto only) then `requireFeature` then `requireRole` then `requireKycTier` then `validate` then `requirePin` then `idempotent()` then the controller. The integration test `tests/integration/app.test.ts` runs this chain.

- **Errors and money.** Never `res.json` by hand; use `sendSuccess` or throw `AppError`. Money in JSON is a string from `toMoneyString`. Money in requests goes through `moneySchema`.
- **`requireAuth`.** Needs a Bearer token, a live `session:<sid>` key, and a user that exists, is not deleted and is not suspended (403 ACCOUNT_SUSPENDED). Role and KYC tier come from the database on every request. It does not check `emailVerifiedAt` (see Open questions).
- **`requirePin`.** Header `x-transaction-pin`, exactly 4 digits (it was 6 until D-27) (a malformed value is VALIDATION_ERROR and does not count). Each try is counted by an atomic database increment before the PIN is compared, so parallel guesses cannot pass 5. Wrong tries answer INVALID_PIN with `data.remainingAttempts`; the fifth wrong PIN locks for 30 minutes (PIN_LOCKED with `data.lockedUntil`) and queues exactly one alert. A correct PIN resets the count. It must run before `idempotent()` so a wrong PIN does not use up the key.
- **`idempotent()`.** Needs `Idempotency-Key` (UUID) and `requireAuth`. The unique insert is the lock. Same key and request, finished: replay with `Idempotent-Replayed: true`. Still running: 409 DUPLICATE_IDEMPOTENCY. Different request: 409 IDEMPOTENCY_KEY_REUSED. Every response is stored, errors and 5xx included, because after an error the outcome of a money action may be unknown; to try again the client sends a new key. Keys live 24 hours per user. Responses are stored encrypted, bound to `userId:key`. If storing fails the key stays IN_PROGRESS (retries get 409, never a second payment). Only JSON responses are captured, so use `sendSuccess` and `AppError`.
- **`rateLimit`.** Over the limit is always 429, never 401. `by: 'user'` reads the user id from the token's verified signature (it runs before `requireAuth`) and falls back to the IP.
- **`requireRole`.** SUPER_ADMIN always passes.
- **`requireMainWeb`.** Allowlist: only `X-App-Surface: web_main`, and the main origin when a browser sends `Origin`. Not security, never a replacement for auth.
- **Provider outcomes.** Only an explicit vendor rejection (HTTP 400, 401, 402, 403, 404, 405, 410, 422, or a body the adapter reads as "no") is `failed`. Timeouts, dropped connections, 5xx, 408, 409, 425, 429 and unknown results are `pending`. Never refund on `pending`. Adapters never auto-retry a POST; they re-query by reference.
- **Sandbox.** `getXProvider({ sandbox: user.isReviewSandbox })` must be used by every module, so a review account never reaches a real vendor.
- **Webhooks.** Verify over the raw bytes with `safeEqual`. A bad signature stores nothing. Build `eventId` from the event type and the object id. A vendor with no registered verifier is refused, not trusted. An event nobody handles becomes FAILED and alerts ops; it is never silently marked IGNORED.
- **Queues.** Job payloads hold ids only. Job ids use `-`, never `:`. Handlers must be idempotent.
- **Logging.** No bodies, headers or query strings are logged. Vendor errors are logged by reason only, never the error object (it can carry credentials).

## Decisions

1. **Commit order.** Queues and sockets come before middleware (the task listed them after), so every commit typechecks and tests on its own: `requirePin` needs `enqueueNotification`, and the socket handshake needs `authenticateAccessToken`.
2. **`requireAuth` and email verification.** Not checked, so foundation's seed users and the auth flow cannot be locked out by a missing `emailVerifiedAt`. The auth module must issue tokens only after the email is verified.
3. **SUPER_ADMIN passes every `requireRole`** (PRD 7: full access).
4. **`AppError.data`.** An optional machine-readable object returned as `error.data`, for `remainingAttempts`, `lockedUntil`, `requiredTier`, `retryAfterSeconds`. The envelope is otherwise unchanged.
5. **Fakes reject, never throw.** A fake lookup returns a rejected promise. The first version threw synchronously and the tests caught it. Script a fake with `fake.control.queueNext('pending', 'failed')`, `setDefault`, `settle(reference, outcome)` (what the next `requery` returns), and read `control.calls`. Sensitive inputs (NIN, BVN, gift card codes, passenger data) are not recorded in `calls`.
6. **Live adapters.** `getXProvider()` throws "The live X adapter has not been built yet" in live mode instead of falling back to the fake. The owning module agent replaces that placeholder in `providers/<capability>/index.ts` with the real adapter.
7. **Webhook verifiers.** Only Paystack is implemented (HMAC-SHA512 of the raw body in `x-paystack-signature`). The other five schemes are not in the docs, so they fail closed until each module calls `registerWebhookVerifier` with the vendor's documented scheme.
8. **Handler wiring.** `modules/index.ts` calls `setWebhookHandlerSource` so the webhooks module can reach every module's handlers without importing the registry (which would be a cycle).
9. **Webhook sweep.** Added because an enqueue can fail after the insert, and a vendor retry would then be dropped as a duplicate. The ingest still answers 200 in that case.
10. **Health failure** answers 500 INTERNAL_ERROR with details. CONTRACTS has no 503 code other than FEATURE_DISABLED.
11. **Global limit** of 600 per minute per IP on `/api/v1`, because users behind one mobile network share an address. Webhooks and `/health` are exempt.
12. **OTP** hashes with a keyed HMAC, not plain SHA-256, so a Redis leak does not expose 6-digit codes. The attempt is counted before the comparison.
13. **Sockets** re-check the session every 5 minutes and drop the connection after a logout.
14. **Stub shapes** for `UserHandle` (no email or phone), `UserContact`, `PushPlatform` and `Receipt` were chosen here because CONTRACTS does not give them. The owning agents may adjust them.
15. **`tests/setup.ts`** loads `.env`, then fills every variable the env needs with a harmless default and puts unreachable placeholders in `TEST_DATABASE_URL` and `TEST_REDIS_URL` when they are unset, so the unit tests always run. It records whether the real ones were set in `WALLECTA_TEST_INFRA`, and `describeIntegration` skips on that flag, not on the placeholders.
16. **`sweepWebhookEvents`** is exported from `modules/webhooks/index.ts` so tests (and a later admin replay button) can call it without importing module internals.
17. **`moneySchema` rejects JSON numbers**, so a float never enters the system. The web client must send strings (DECISIONS D-06).

## Verified / not verified

Ran and passing on top of `35fb411`, with Node 24.24 and `npm ci`: `npm run typecheck`, `npm run lint`, `npm run lint:selftest` (28 of 28), `npm run build`, and `npm test`: 35 files, 359 tests (68 are foundation's), run twice in a row. The integration tests ran against real PostgreSQL 16 and Redis 7, not mocks. With `TEST_DATABASE_URL` and `TEST_REDIS_URL` unset, 26 files pass and 9 integration files skip. The compiled `dist/server.js` and `dist/worker.js`, and the `tsx` versions, were started: `/health` answered 200, an unknown route answered the NOT_FOUND envelope, the daily cleanup job removed an expired idempotency key, and both processes exited 0 on SIGTERM.

Not verified:

- **Migrations.** The sandbox cannot download the Prisma schema engine (the same limit foundation reports), so the test tables were not made by `prisma migrate` or `db push`. A throwaway script read foundation's `prisma/schema/*.prisma` and wrote the DDL (23 tables and 32 enums, the same counts foundation reports), then `prisma/sql/constraints.sql` was applied. The code uses the Prisma client only (plus `SELECT 1`), so table and column names do not matter to it. Rerun the suite once on a database made by the real CLI, or let CI do it.
- **The CI workflow** was read, not run on GitHub. Its steps match the commands above. CI uses PostgreSQL 17; this ran on 16.
- **Real services.** No real SMTP server, Paystack payload or Telegram bot was contacted. The Paystack verifier is tested against a signature computed the documented way. Two API processes sharing the socket adapter were not run; the same-process and worker-to-API paths were.
- **Seed users.** The seeded admin and reviewer were not exercised.

## Requests

- **Foundation:** nothing needed. The names and types this code relies on (see Data and Config) all match the real `src/config` and schema. One note for the owner: `IdempotencyKey.responseBodyEncrypted` holds `v1.<iv>.<tag>.<ciphertext>` text, bound to `userId:key`.
- **Contract owner:** add to CONTRACTS the items that are new here: `error.data` (section 5), the `Idempotent-Replayed` response header (section 6), the `webhooks:sweep` job (section 10), `registerWebhookVerifier` (section 9), and the `common/utils` helpers `keyedHash`, `cookieOptions`, `authenticateAccessToken`, `notImplemented`.
- **Notifications agent:** process `notifications:send` with `NotificationInput` (type `PIN_LOCKED` is sent by `requirePin`); register a Push adapter in `providers/push/index.ts`.
- **Auth agent:** issue tokens only after email verification, and write `session:<sid>` with a TTL. The seeded admin and reviewer have `emailVerifiedAt` set only if foundation's seed sets it; check that before relying on them. Use `cookieOptions` for the refresh cookie, and `issueOtp` with `renderEmail` and `getEmailProvider` for codes.
- **Every service agent:** call `registerWebhookVerifier` for your vendor in your module's `index.ts`, and add your `webhooks` handlers to your `AppModule`.

## Open questions

1. Should `requireAuth` reject users whose email is not verified? Today it does not (decision 2).
2. Is replaying 5xx responses from `idempotent()` acceptable? The alternative lets a retry run a money action twice after an unknown failure.
3. What are the signature schemes of VTU.ng, Fleexa, Tiqwa, Maplerad and Yellow Card webhooks? Until known they are refused.
4. Do the stub shapes in decision 14 suit the users, notifications and receipts agents?
5. `BRAND_COLOR` in `templates/emails/styles.ts` is a placeholder (`#0F766E`).

## File map

- `src/app.ts`: Builds the Express app (no listen): headers, CORS, /health, raw webhook route, JSON, /api/v1 modules, admin guard, 404, error handler.
- `src/common/errors/AppError.ts`: AppError class, FieldError type, isAppError.
- `src/common/errors/__tests__/errors.test.ts`: Unit test.
- `src/common/errors/codes.ts`: ERROR_CODES with status and default message for the 25 codes.
- `src/common/errors/index.ts`: Barrel for errors.
- `src/common/errors/zod.ts`: zodToDetails: ZodError to FieldError[].
- `src/common/middleware/__tests__/error-handler.test.ts`: Unit test.
- `src/common/middleware/__tests__/guards.test.ts`: Unit test.
- `src/common/middleware/__tests__/validate.test.ts`: Unit test.
- `src/common/middleware/auth.middleware.ts`: requireAuth.
- `src/common/middleware/error-handler.middleware.ts`: errorHandler and toAppError (AppError, Zod, Prisma, body parser).
- `src/common/middleware/feature.middleware.ts`: requireFeature.
- `src/common/middleware/idempotency.middleware.ts`: idempotent().
- `src/common/middleware/index.ts`: Barrel for all middleware.
- `src/common/middleware/kyc.middleware.ts`: requireKycTier.
- `src/common/middleware/not-found.middleware.ts`: notFound.
- `src/common/middleware/pin.middleware.ts`: requirePin with atomic attempt counting, lock and one alert.
- `src/common/middleware/rate-limit.middleware.ts`: rateLimit (Redis store, named buckets, by ip or user).
- `src/common/middleware/rbac.middleware.ts`: requireRole.
- `src/common/middleware/request-id.middleware.ts`: requestId and requestLogger.
- `src/common/middleware/surface.middleware.ts`: requireMainWeb.
- `src/common/middleware/validate.middleware.ts`: validate and getValidated.
- `src/common/types/app-module.ts`: The AppModule type.
- `src/common/types/auth.ts`: AuthContext and AppSurface types.
- `src/common/types/express.ts`: Adds requestId, auth and validated to Express Request.
- `src/common/utils/__tests__/crypto.test.ts`: Unit test.
- `src/common/utils/__tests__/jwt.test.ts`: Unit test.
- `src/common/utils/__tests__/money.test.ts`: Unit test.
- `src/common/utils/__tests__/origins.test.ts`: Unit test.
- `src/common/utils/__tests__/pagination.test.ts`: Unit test.
- `src/common/utils/__tests__/phone.test.ts`: Unit test.
- `src/common/utils/__tests__/reference.test.ts`: Unit test.
- `src/common/utils/__tests__/response.test.ts`: Unit test.
- `src/common/utils/__tests__/settings.test.ts`: Unit test.
- `src/common/utils/__tests__/telegram.test.ts`: Unit test.
- `src/common/utils/audit.ts`: writeAudit.
- `src/common/utils/auth-context.ts`: authenticateAccessToken, shared by requireAuth and sockets.
- `src/common/utils/crypto.ts`: AES-256-GCM encrypt and decrypt, sha256, keyedHash, blindIndex, safeEqual.
- `src/common/utils/jwt.ts`: signAccessToken and verifyAccessToken.
- `src/common/utils/money.ts`: moneySchema, cryptoAmountSchema, toMoneyString.
- `src/common/utils/not-implemented.ts`: notImplemented, used by typed stubs.
- `src/common/utils/origins.ts`: allowedOrigins, isAllowedOrigin, normalizeOrigin.
- `src/common/utils/otp.ts`: issueOtp and assertOtp (Redis, hashed, 5 tries, 60 s resend wait).
- `src/common/utils/pagination.ts`: paginationSchema, pageArgs, pageMeta.
- `src/common/utils/phone.ts`: phoneSchema (Nigerian mobile to E.164).
- `src/common/utils/reference.ts`: newReference (WLT-YYYYMMDD-XXXXXX, Lagos date).
- `src/common/utils/response.ts`: sendSuccess and PageMeta.
- `src/common/utils/security-config.ts`: corsOptions, helmetOptions, cookieOptions.
- `src/common/utils/settings.ts`: getSetting with a 10 second cache.
- `src/common/utils/shutdown.ts`: onShutdown: signals, crashes, forced exit after 15 s.
- `src/common/utils/telegram.ts`: alertOps (never throws, optional dedupe).
- `src/modules/__tests__/registry.test.ts`: Unit test.
- `src/modules/admin/admin.routes.ts`: Empty router for the module skeleton.
- `src/modules/admin/index.ts`: Module export (AppModule) and public re-exports.
- `src/modules/auth/auth.routes.ts`: Empty router for the module skeleton.
- `src/modules/auth/index.ts`: Module export (AppModule) and public re-exports.
- `src/modules/bills/bills.routes.ts`: Empty router for the module skeleton.
- `src/modules/bills/index.ts`: Module export (AppModule) and public re-exports.
- `src/modules/cards/cards.routes.ts`: Empty router for the module skeleton.
- `src/modules/cards/index.ts`: Module export (AppModule) and public re-exports.
- `src/modules/crypto/crypto.routes.ts`: Empty router for the module skeleton.
- `src/modules/crypto/index.ts`: Module export (AppModule) and public re-exports.
- `src/modules/esims/esims.routes.ts`: Empty router for the module skeleton.
- `src/modules/esims/index.ts`: Module export (AppModule) and public re-exports.
- `src/modules/flights/flights.routes.ts`: Empty router for the module skeleton.
- `src/modules/flights/index.ts`: Module export (AppModule) and public re-exports.
- `src/modules/giftcards/giftcards.routes.ts`: Empty router for the module skeleton.
- `src/modules/giftcards/index.ts`: Module export (AppModule) and public re-exports.
- `src/modules/index.ts`: The module registry and webhook handler wiring.
- `src/modules/kyc/index.ts`: Module export (AppModule) and public re-exports.
- `src/modules/kyc/kyc.routes.ts`: Empty router for the module skeleton.
- `src/modules/notifications/index.ts`: Module export (AppModule) and public re-exports.
- `src/modules/notifications/notifications.routes.ts`: Empty router for the module skeleton.
- `src/modules/notifications/notifications.service.ts`: Typed stubs: registerPushToken, deactivatePushToken.
- `src/modules/receipts/index.ts`: Module export (AppModule) and public re-exports.
- `src/modules/receipts/receipts.routes.ts`: Empty router for the module skeleton.
- `src/modules/receipts/receipts.service.ts`: Typed stub: getReceipt.
- `src/modules/support/index.ts`: Module export (AppModule) and public re-exports.
- `src/modules/support/support.routes.ts`: Empty router for the module skeleton.
- `src/modules/users/index.ts`: Module export (AppModule) and public re-exports.
- `src/modules/users/users.routes.ts`: Empty router for the module skeleton.
- `src/modules/users/users.service.ts`: Typed stubs: findUserByHandle, getUserContact, setKycTier.
- `src/modules/wallet/index.ts`: Module export (AppModule) and public re-exports.
- `src/modules/wallet/wallet.routes.ts`: Empty router for the module skeleton.
- `src/modules/wallet/wallet.service.ts`: Typed stubs for CONTRACTS section 8.
- `src/modules/wallet/wallet.types.ts`: NewTransaction, Balances, TransactionFilters, ProviderOutcome.
- `src/modules/webhooks/__tests__/verifiers.test.ts`: Unit test.
- `src/modules/webhooks/index.ts`: webhooksModule and public exports.
- `src/modules/webhooks/webhooks.dispatch.ts`: setWebhookHandlerSource and getWebhookHandlers.
- `src/modules/webhooks/webhooks.jobs.ts`: process and sweep jobs, startWebhookWorkers.
- `src/modules/webhooks/webhooks.routes.ts`: POST /:provider ingress router.
- `src/modules/webhooks/webhooks.service.ts`: ingestWebhook.
- `src/modules/webhooks/webhooks.verifiers.ts`: Verifier registry and the Paystack verifier.
- `src/providers/__tests__/factory.test.ts`: Unit test.
- `src/providers/__tests__/fakes-paid.test.ts`: Unit test.
- `src/providers/__tests__/fakes.test.ts`: Unit test.
- `src/providers/__tests__/http.test.ts`: Unit test.
- `src/providers/__tests__/smtp.test.ts`: Unit test.
- `src/providers/bills/fake.ts`: Fake adapter, controllable through `control`.
- `src/providers/bills/index.ts`: Factory (fake, sandbox, live placeholder) and exports.
- `src/providers/bills/types.ts`: Interface for this vendor capability.
- `src/providers/cards/fake.ts`: Fake adapter, controllable through `control`.
- `src/providers/cards/index.ts`: Factory (fake, sandbox, live placeholder) and exports.
- `src/providers/cards/types.ts`: Interface for this vendor capability.
- `src/providers/crypto/fake.ts`: Fake adapter, controllable through `control`.
- `src/providers/crypto/index.ts`: Factory (fake, sandbox, live placeholder) and exports.
- `src/providers/crypto/types.ts`: Interface for this vendor capability.
- `src/providers/email/fake.ts`: Fake adapter, controllable through `control`.
- `src/providers/email/index.ts`: Factory (fake, sandbox, live placeholder) and exports.
- `src/providers/email/smtp.ts`: Real nodemailer SMTP adapter.
- `src/providers/email/types.ts`: Interface for this vendor capability.
- `src/providers/esims/fake.ts`: Fake adapter, controllable through `control`.
- `src/providers/esims/index.ts`: Factory (fake, sandbox, live placeholder) and exports.
- `src/providers/esims/types.ts`: Interface for this vendor capability.
- `src/providers/factory.ts`: resolveProvider and notBuilt.
- `src/providers/fake.ts`: FakeControl: script, record and settle fake adapters.
- `src/providers/flights/fake.ts`: Fake adapter, controllable through `control`.
- `src/providers/flights/index.ts`: Factory (fake, sandbox, live placeholder) and exports.
- `src/providers/flights/types.ts`: Interface for this vendor capability.
- `src/providers/giftcards/fake.ts`: Fake adapter, controllable through `control`.
- `src/providers/giftcards/index.ts`: Factory (fake, sandbox, live placeholder) and exports.
- `src/providers/giftcards/types.ts`: Interface for this vendor capability.
- `src/providers/http.ts`: createVendorClient and toOutcomeFromError.
- `src/providers/index.ts`: Barrel for providers.
- `src/providers/kyc/fake.ts`: Fake adapter, controllable through `control`.
- `src/providers/kyc/index.ts`: Factory (fake, sandbox, live placeholder) and exports.
- `src/providers/kyc/types.ts`: Interface for this vendor capability.
- `src/providers/payments/fake.ts`: Fake adapter, controllable through `control`.
- `src/providers/payments/index.ts`: Factory (fake, sandbox, live placeholder) and exports.
- `src/providers/payments/types.ts`: Interface for this vendor capability.
- `src/providers/push/fake.ts`: Fake adapter, controllable through `control`.
- `src/providers/push/index.ts`: Factory (fake, sandbox, live placeholder) and exports.
- `src/providers/push/types.ts`: Interface for this vendor capability.
- `src/providers/types.ts`: ProviderOutcome, ProviderContext, VendorBalance.
- `src/queues/__tests__/queue-guards.test.ts`: Unit test.
- `src/queues/constants.ts`: QUEUES and JOBS names.
- `src/queues/index.ts`: Barrel plus closeQueues.
- `src/queues/notifications.ts`: enqueueNotification and its input type.
- `src/queues/platform.jobs.ts`: Daily maintenance cleanup job and its schedule.
- `src/queues/queue.ts`: enqueue, scheduleRecurring, getQueue, payload and job id guards.
- `src/queues/worker.ts`: createWorker (one worker per queue, merged handlers), closeWorkers.
- `src/server.ts`: API entrypoint: HTTP server, sockets, graceful shutdown.
- `src/sockets/index.ts`: initSockets, emitToUser, closeSockets.
- `src/templates/emails/__tests__/layout.test.ts`: Unit test.
- `src/templates/emails/layout.ts`: renderEmail: escaped HTML and text email.
- `src/templates/emails/styles.ts`: Email CSS and BRAND_COLOR.
- `src/templates/index.ts`: Barrel for templates.
- `src/worker.ts`: Worker entrypoint: platform and module workers, recurring jobs, graceful shutdown.
- `tests/architecture.test.ts`: Enforces the import, env, console and default export rules.
- `tests/helpers/app.ts`: buildTestApp for middleware tests.
- `tests/helpers/factories.ts`: createUser, signIn, deleteUsers, hashForTest.
- `tests/helpers/infra.ts`: hasInfra and describeIntegration.
- `tests/helpers/socket-client.ts`: Minimal Socket.IO client over WebSocket.
- `tests/integration/app.test.ts`: Integration test (needs Postgres and Redis).
- `tests/integration/auth-rate-limit.test.ts`: Integration test (needs Postgres and Redis).
- `tests/integration/idempotency.test.ts`: Integration test (needs Postgres and Redis).
- `tests/integration/maintenance.test.ts`: Integration test (needs Postgres and Redis).
- `tests/integration/otp-audit.test.ts`: Integration test (needs Postgres and Redis).
- `tests/integration/pin.test.ts`: Integration test (needs Postgres and Redis).
- `tests/integration/queues.test.ts`: Integration test (needs Postgres and Redis).
- `tests/integration/sockets.test.ts`: Integration test (needs Postgres and Redis).
- `tests/integration/webhooks.test.ts`: Integration test (needs Postgres and Redis).
- `tests/setup.ts`: Test environment; always replaces DATABASE_URL and REDIS_URL.
