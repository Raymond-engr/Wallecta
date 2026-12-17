# Wallecta server: architecture rules

Every model or developer working in `server/` follows this file. It exists so that different
agents can build different parts in parallel and the result reads as one codebase.

## 0. Read order and precedence

Before writing code, read in this order:

1. This file, then [`docs/PROJECT_CONTEXT.md`](docs/PROJECT_CONTEXT.md) (what the product is and why).
2. [`docs/CONTRACTS.md`](docs/CONTRACTS.md): the frozen shared surface (env vars, error codes,
   data model, public interfaces, queues, routes, ownership).
3. [`docs/DECISIONS.md`](docs/DECISIONS.md): where we deliberately differ from the PRD, and what is still open.
4. `docs/continue/<your-area>.md` and `docs/handoff/<your-area>.md`, if they exist.
5. The handoff of every area you depend on (not its source code).
6. The relevant sections of `Wallecta_Backend_PRD.docx` (attached by the owner; do not commit it, this repo is public).

When sources disagree: **DECISIONS > this file > CONTRACTS > PRD > reference repos.**
The PRD wins on product behaviour unless DECISIONS says otherwise. If something is missing or
ambiguous, do not invent silently: pick the safest option, and record it under "Open questions" in your handoff.

## 1. Stack

| Concern | Choice | Notes |
|---|---|---|
| Runtime | Node 24 LTS | Node 20 (named in the PRD) is end of life. |
| Language | TypeScript `~6.0.3`, `strict` | Do **not** install TS 7: `typescript-eslint` needs `<6.1`. |
| Modules | `"type": "commonjs"`, `"module": "nodenext"` | Relative imports have no file extension. |
| HTTP | Express 5 | |
| Database | PostgreSQL 16+ | |
| ORM | Prisma **7.10.1, pinned exactly** (`prisma`, `@prisma/client`, `@prisma/adapter-pg`) | `npm i prisma` without a version installs an 8.0 release candidate. |
| Queues | **BullMQ 6** on Redis 7+ | **Not Agenda.** No Mongo anywhere. |
| Redis client | ioredis | |
| Validation | Zod 4 | |
| Auth | argon2id, jsonwebtoken (access), opaque refresh tokens in Redis | |
| Realtime | socket.io 4 with Redis adapter and emitter | |
| Logging | winston | |
| Tests | vitest + supertest | |

Do not add or upgrade a dependency unless your task owns `package.json`. Ask for it in your handoff.

### Version traps (code from memory is often wrong here)

- **Prisma 7:** generator is `prisma-client` with an explicit `output`; import from
  `generated/prisma/client`, never from `@prisma/client`. The client needs a driver adapter
  (`PrismaPg`). The datasource URL lives in `prisma.config.ts`, not in the schema. `.env` is not
  auto-loaded. Run `prisma generate` yourself after schema changes.
- **Zod 4:** `z.email()`, `z.uuid()`, `error.issues` (there is no `error.errors`), `z.enum(PrismaEnum)`.
- **Express 5:** rejected promises reach the error handler by themselves (no `asyncHandler`).
  `req.query` is read-only. `req.body` is `undefined` when there is no body.
- **BullMQ 6:** recurring jobs use `queue.upsertJobScheduler`. A custom `jobId` cannot contain `:`.
- **Sandbox without access to `binaries.prisma.sh`:** `PRISMA_SCHEMA_ENGINE_BINARY=/bin/true`
  lets `prisma generate` and `validate` run. Migrations still need the real engine.

## 2. Layout

This is a modular monolith: one deployable API plus one worker process, split into modules.

```
server/
  prisma.config.ts
  prisma/schema/<area>.prisma      one file per owning module
  prisma/migrations/  prisma/seed.ts
  src/
    app.ts        builds the Express app (no listen)
    server.ts     HTTP + socket.io bootstrap, graceful shutdown
    worker.ts     BullMQ worker process
    config/       env, features, logger, prisma, redis
    common/
      errors/  middleware/  types/  utils/
    modules/
      index.ts    registry of all modules
      auth users kyc wallet bills giftcards esims flights cards crypto
      receipts notifications support webhooks admin
    providers/<capability>/        vendor adapters
    queues/  sockets/  templates/
  tests/          shared test helpers and cross-module tests
```

## 3. Module anatomy

Every module uses the same file names. Create only the ones you need.

```
modules/wallet/
  index.ts                  PUBLIC. The only file other code may import.
  wallet.routes.ts          paths + middleware + controller, nothing else
  wallet.controller.ts      HTTP in, HTTP out
  wallet.service.ts         business logic; knows nothing about req/res
  wallet.schema.ts          Zod request schemas + inferred types
  wallet.jobs.ts            BullMQ processors
  wallet.webhooks.ts        webhook handlers
  wallet.admin.routes.ts    admin endpoints for this module
  wallet.admin.controller.ts
  __tests__/
```

- A service over ~300 lines is split into `services/<verb-noun>.service.ts`.
- Services call Prisma directly. No repository classes, no DI container.
- Each module owns its admin endpoints. There is no god `admin` module.

Controller shape (the only one used):

```ts
export async function withdraw(req: Request, res: Response) {
  const { body } = getValidated(req, withdrawSchema);
  const result = await requestWithdrawal(req.auth!.userId, body);
  sendSuccess(res, { status: 202, message: 'Withdrawal submitted', data: result });
}
```

## 4. Boundaries

1. Import another module only through its `index.ts`: `from '../wallet'`, never `from '../wallet/wallet.service'`.
2. Every table has **one owning module** (CONTRACTS §12). Only the owner reads or writes it with
   Prisma. Others call the owner's public functions. Exception: shared infrastructure listed there.
3. Direction: `modules -> common, config, providers, queues, sockets`. None of those import a module
   (`modules/index.ts` is loaded only by `app.ts`, `server.ts` and `worker.ts`).
4. No circular module dependencies. If A must tell B something B depends on A for, enqueue a job.
5. **Money moves only through the wallet module.** No other code writes `Wallet`, `LedgerEntry`,
   `Transaction` or `WalletHold`.

## 5. API conventions

- Base path `/api/v1`. Webhooks are at `/api/webhooks/<provider>`.
- Paths kebab-case and plural where they are collections. JSON keys camelCase. IDs are UUIDs.
  Dates are ISO 8601 UTC. The business day for limits and reports is `Africa/Lagos`.
- Envelope, always, through `sendSuccess` and the error handler:

```jsonc
{ "success": true,  "message": "...", "data": {}, "meta": { "page": 1, "limit": 20, "total": 0, "totalPages": 0 } }
{ "success": false, "message": "...", "error": { "code": "INSUFFICIENT_FUNDS", "details": [{ "field": "amount", "message": "..." }] } }
```

- `meta` only on lists. `?page=1&limit=20`, limit capped at 100.
- Error codes come from CONTRACTS §5. Throw `new AppError(code, message, details)`. Never `res.status().json()` by hand.
- `201` created, `200` done, **`202` accepted but not final** (`data.status` is `PENDING` or `PROCESSING`).
- **Money in JSON is a decimal string** (`"1500.00"`, crypto 8 dp). Requests go through `moneySchema`.
- Every request is validated with `validate({ body, query, params })`. Controllers read
  `getValidated(...)`, never `req.body` or `req.query`.

Middleware order on a route (skip what does not apply, never reorder):

```
rateLimit -> requireAuth -> requireMainWeb -> requireFeature -> requireRole -> requireKycTier
          -> validate -> requirePin -> idempotent -> controller
```

Validation runs before the PIN so a malformed request cannot burn a PIN attempt, and the PIN runs
before idempotency so a wrong PIN does not consume the key.

## 6. Money and ledger (not negotiable)

- Use `Prisma.Decimal`. Never `number`, `parseFloat` or `Math.round` on money. Fiat `Decimal(18,2)`,
  crypto `Decimal(24,8)`. Kobo conversion happens only inside the Paystack adapter.
- Every balance change happens inside `prisma.$transaction`, in this order: lock the wallet row
  (`SELECT ... FOR UPDATE`), **read balances after the lock**, check balance and limits, write the
  `LedgerEntry` rows, update the cached balances.
- Two wallets (P2P): lock in ascending wallet id order, or transfers deadlock.
- `LedgerEntry` is append-only. No update, no delete. Corrections are new entries.
- Every ledger row has a deterministic unique `idempotencyKey`
  (`<operation>:<transactionId>:<bucket>:<direction>`), so replaying an operation cannot apply it twice.
- Invariant per wallet and bucket: credits minus debits equals the cached balance. Test it.
- Balances can never go negative (database `CHECK` constraints back up the code).
- **Revenue facts are written when the money moves, never rebuilt later.** Each transaction stores what
  the user was charged (`amountNgn` plus `feeNgn`), what Wallecta paid the provider or gateway
  (`costNgn`), the net margin (`profitSpreadNgn`) and the exact rate, markup and fee rule used
  (`pricingSnapshot`). For a purchase `profitSpreadNgn = amountNgn + feeNgn - costNgn`; for a sell it is the
  provider's wholesale value minus the payout. Editing a rate later never changes past rows.
- A release or refund returns money to **the buckets it came from**.
- Transaction status changes are conditional (`updateMany where { id, status: expected }`), so a
  webhook and a re-query racing each other apply only once. Allowed moves:

```
PENDING -> PROCESSING | PENDING_MANUAL_PAYOUT | SUCCESS | FAILED
PENDING_MANUAL_PAYOUT -> PROCESSING | SUCCESS | FAILED
PROCESSING -> SUCCESS | FAILED
SUCCESS -> REFUNDED
FAILED, REFUNDED: final
```

An outcome that contradicts a final state moves no money: set `needsReview` and alert ops.

## 7. Calling providers

Every vendor sits behind an interface in `src/providers/<capability>/`, with a real adapter and a
fake one, chosen by `PROVIDERS_MODE`. Adapters never touch the database.

**Never call a provider inside a database transaction.** The pattern for every paid action:

1. `reserveDebit`: holds the money and creates a `PENDING` transaction that **carries the request's
   idempotency key**. Commit. A retry with the same key returns the same row.
2. If the row is not `PENDING`, do not call the provider: answer from the row's state (the request
   is already in flight, or finished).
3. `beginProviderCall(id)` moves `PENDING` to `PROCESSING`. Only the caller that wins this
   conditional update may call the provider, so a vendor is never started twice.
4. Call the provider, passing **our** `reference` as its request / idempotency id.
5. `settleTransaction(id, outcome)`.

An adapter returns exactly one of:

| Outcome | When | Effect |
|---|---|---|
| `success` | provider confirms | capture the hold |
| `failed` | provider **definitively** rejected: nothing was or will be delivered | release the hold |
| `pending` | timeout, network error, 5xx, unknown status, anything unclear | status `PROCESSING`, re-query later |

**A timeout is not a failure. Never refund on `pending`.** The vendor may well have delivered, and
refunding then pays for it twice. A settlement sweeper re-queries stale transactions; after the
maximum age it sets `needsReview` for a human. It never auto-refunds.

Do not auto-retry a non-idempotent vendor `POST`. Re-query instead.

## 8. Idempotency (client to server)

Money-moving endpoints require an `Idempotency-Key` header (UUID), applied with `idempotent()`.

- New key: run the handler, store the status and body (encrypted: bodies may contain codes or tokens).
- Same key, same request, finished: replay the stored response with `Idempotent-Replayed: true`.
- Same key, still running: `409 DUPLICATE_IDEMPOTENCY`.
- Same key, different request: `409 IDEMPOTENCY_KEY_REUSED`.
- **A `5xx` response is not stored** and the key is released, so a retry runs the handler again.
  A key still `IN_PROGRESS` after 60 seconds (the process died) can be taken over by a retry.
  `4xx` and `2xx` responses are stored.

Keys are scoped to `(userId, key)`. The middleware alone is not what keeps money safe: the
`Transaction` row carries the key (`reserveDebit` and `openCredit` take `idempotencyKey`), so a
retried request lands on its own transaction and the step 2 and 3 checks in section 7 stop a second
charge or a second vendor call. Decision D-17.

## 9. Webhooks

1. Mounted before `express.json()` with a raw body parser.
2. Verify the signature over the raw bytes with `timingSafeEqual`. Bad signature: `401`, store nothing.
3. Insert `WebhookEvent`, unique on `(provider, eventId)`. Build `eventId` from event type **and**
   object id (vendor ids from different object types collide). Duplicate: `200`, stop.
4. Answer `200` quickly and process in the `webhooks` queue. Handlers are idempotent.
5. Before crediting money, confirm with the vendor's verify endpoint and compare amount, currency and reference.
6. No global rate limit on webhook routes (vendors send bursts from few IPs).

## 10. Jobs

- BullMQ only, through the helpers in `src/queues/`. Queue and job names are constants (CONTRACTS §10).
- Payloads hold ids. No PII, secrets, card codes or PINs.
- Processors are idempotent: any job can run twice.
- Deterministic `jobId` with `-` separators where duplicates matter.
- Defaults: 5 attempts, exponential backoff, bounded `removeOnComplete` / `removeOnFail`.
- **The database is the source of truth; a job only speeds things up.** If Redis loses a job, a
  sweeper must still find the row and finish it.
- The API process only enqueues. Processors run in `worker.ts`.
- Production Redis uses `maxmemory-policy noeviction`.

## 11. Auth and security

- Passwords and PINs: argon2id. OTPs: 6 digits from `crypto.randomInt`, stored hashed in Redis,
  10 minute TTL, 5 attempts, 60 s resend cooldown.
- Access token: JWT, 15 min, claims `sub`, `role`, `sid`. Middleware also checks that the session
  is still live in Redis and that the user is not suspended or deleted.
- Refresh token: random 256 bits, stored hashed, 30 days, rotated on every use with a 30 s grace
  window for parallel requests. Reuse after the grace window revokes the session. Web: `HttpOnly`,
  `Secure`, `SameSite=Lax` cookie scoped to the API host. Mobile (`X-App-Surface: mobile`): in the body.
- Rate limits are stored in Redis, with separate buckets for login, refresh, OTP and money routes.
  Over the limit is `429`, never `401`.
- Transaction PIN: header `x-transaction-pin`. 5 failures lock for 30 minutes (atomic counter).
- Encrypt at rest with AES-256-GCM (`common/utils/crypto`): NIN/BVN, document numbers, passport
  data, gift card codes, utility tokens. Use a blind index to find duplicates.
- Never log or return: password, PIN, OTP, tokens, cookies, `authorization`, NIN, BVN, card code,
  PAN, CVV, vendor secrets.
- Every query for user data filters by `req.auth.userId`. A missing or foreign record is `404`.
- Admin changes to money, rates, users or settings write an `AuditLog` row with a reason, in the same transaction.
- **Surface gating** (crypto): allowed only for `X-App-Surface: web_main` from the main web origin.
  This is store compliance, not security: it never replaces auth.
- **Review sandbox accounts** (`isReviewSandbox`) never reach a real provider or real money: fake
  adapters only, and no P2P to or from a normal account.

## 12. Database

- Models PascalCase, fields camelCase, tables and columns snake_case via `@map` / `@@map`.
- `id String @id @default(uuid(7)) @db.Uuid`. Timestamps `@db.Timestamptz(3)`.
- Index every foreign key and every query path. No cascading deletes on financial records.
- Account deletion anonymises; it never deletes ledger rows.
- Migrations are forward-only and additive. Name them `<area>_<change>`. Never edit an applied one.
- Edit only your own `<area>.prisma`. Report schema changes in your handoff.

## 13. Config, logging, errors

- Only `src/config/env.ts` reads `process.env` (and `prisma.config.ts`, tests). Invalid config stops the boot.
- New env var: add to `env.ts` and `.env.example` together.
- Log with the shared logger, never `console.*`. Every request log carries a `requestId`.
- Unknown errors return `500 INTERNAL_ERROR` with no internal detail.

## 14. Style

- Named exports only. Plain functions. Classes only for `AppError` and adapters that hold a client.
- Files kebab-case with a role suffix (`gift-card-rate.service.ts`). No `any`. No default exports
  (config files that require one excepted).
- `async`/`await`, no `.then` chains. Early returns over nesting.
- Comments explain why, not what.
- Commits: `feat(server/wallet): ...`, `fix(server/auth): ...`, `chore(server): ...`, `docs(server/bills): ...`.

## 15. Done means

- [ ] `npm run typecheck`, `lint`, `test`, `build` pass.
- [ ] Tests cover the happy path and each error code you throw.
- [ ] Money code also has tests for: two concurrent debits, a replayed idempotency key and webhook,
      a provider `pending` outcome, and the ledger invariant.
- [ ] `.env.example` is current.
- [ ] Handoff and continue files written (§16).

State plainly in the handoff anything you could not run (no database, no network).

## 16. Handoff and continue files

Every area has two files. Templates are in each folder.

- `docs/handoff/<area>.md`: **what exists now.** Another agent must be able to use your area from
  this file plus your `index.ts`, without reading the rest. Rewrite it to match reality; do not append a diary.
- `docs/continue/<area>.md`: **what is left**, detailed enough for a fresh model with no chat
  history. If nothing is left, say `Status: complete`.

Rules:

1. Write both whether you finished or not.
2. Update `continue` after each sub-task, not only at the end. You can run out of context or
   limits at any moment.
3. When running low, stop at a compiling state and write both files first.
4. They ship in your patch, as the last commit.
5. A change to behaviour without a handoff update is incomplete.

Area names: `foundation`, `platform-core`, then the module name (`wallet`, `auth`, ...).

## 17. Working in parallel

1. One agent, one area. Edit only the paths your task owns.
2. Frozen for module agents: `package.json`, lockfile, `src/config/**`, `src/common/**`,
   `src/modules/index.ts`, other modules, other `.prisma` files.
3. Need a shared change? Describe it under "Requests" in your handoff. If you are blocked without
   it, make it a **separate commit** titled `chore(server/shared): ...` that touches nothing else.
4. Start from the latest `origin/staging`. Small logical commits.
5. Deliver one file: `git format-patch <base>..HEAD --stdout > <area>.patch`, and say which base commit it is on.
6. The owner applies it with `git am --keep-cr <area>.patch` (or `git apply`).

## 18. Reference repositories (ideas, not rules)

- [`drid-uniben/ubjsti-server` (staging)](https://github.com/drid-uniben/ubjsti-server/tree/staging):
  the owner's house style for layout, middleware and error handling. It uses Mongo and Agenda: adapt, never copy those.
- [`ab-tech-dev/dandelionz`](https://github.com/ab-tech-dev/dandelionz) (Django), for secure or complex parts only:
  - `transactions/models.py` (`Wallet._apply`): row locking, idempotent ledger writes
  - `transactions/wallet_checkout.py`: holds, releases, sweeping, bucket order
  - `transactions/tasks.py`: scheduled sweepers
  - `transactions/views.py` (`PaystackWebhookView`): signature check, event de-duplication
  - `users/services/payout_service.py`: withdrawals
  - `users/notification_service.py`: Expo push
- [`Raymond-engr/dandelionz_app`](https://github.com/Raymond-engr/dandelionz_app): how the web and mobile clients consume an API.

Do not copy the reference's Django structure. Where it conflicts with this file, this file wins.
