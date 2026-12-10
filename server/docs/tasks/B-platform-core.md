# Task B: platform core (the rest of the boilerplate)

Area name: `platform-core`. You are one of two agents working at the same time.

**Before anything:** read `server/AGENTS.md`, `server/ARCHITECTURE.md`, `server/docs/CONTRACTS.md`,
`server/docs/DECISIONS.md`, `server/docs/tasks/A-foundation.md`, and the attached
`Wallecta_Backend_PRD.docx` (never commit it: public repo).

## Goal

Build everything in `src/` except `src/config`, so that after this, a module agent adds its feature
by editing **only its own folder**.

## Working beside agent A

If you were given `foundation.patch`, apply it first (`git am --keep-cr`) and skip the rest of this section.

Otherwise, from the latest `main`:

1. Make a throwaway commit, `scratch: stand-in for foundation`: delete `server/src`; add a minimal
   `package.json` and `tsconfig` using the versions in task A; stand-ins for `src/config/*` matching
   CONTRACTS §2; and a Prisma schema following CONTRACTS §12 for the models you touch.
2. Build on top, adding files **only** under your paths (CONTRACTS §1).
3. Export without the scratch commit: `git format-patch <scratch-sha>..HEAD --stdout`.

Match names in CONTRACTS exactly. Put anything you needed from A under "Requests" in your handoff.

## Salvage from the old code

Read it with `git show 6827b1c:server/src/<path>`.

- `utils/securityConfig.ts`: CORS and Helmet options. Allow the headers in CONTRACTS §6.
- `middleware/auth.middleware.ts`: rate limit is `429`, never `401`; separate buckets. Back them with Redis.
- `services/email.service.ts` and `templates/**/styles.ts`: SMTP adapter and base email layout.

Do not carry over: `asyncHandler`, class singletons, default exports, the in-memory limiter, Mongo
error mapping, or the `status: "fail"` response shape.

## Build, in this order

1. **Errors and responses:** `AppError`, codes, `sendSuccess`, `requestId`, `notFound`,
   `errorHandler` (maps `AppError`, Zod, Prisma `P2002` -> `CONFLICT`, `P2025` -> `NOT_FOUND`,
   body parser errors -> `VALIDATION_ERROR`, everything else `INTERNAL_ERROR`).
2. **Utils** in CONTRACTS §6, with tests. Shared test setup goes in `tests/setup.ts`.
3. **Middleware** in CONTRACTS §6, with tests. `requirePin` counts failures atomically, locks at 5
   and enqueues an alert. `idempotent()` implements all of ARCHITECTURE §8, including two
   concurrent first requests.
4. **Queues and sockets** (Redis adapter, and emitter so the worker can emit).
5. **Providers:** `types.ts`, `http.ts` (timeouts; timeout, network, 5xx and unknown map to
   `pending`; only an explicit vendor rejection maps to `failed`). For each of payments, kyc,
   bills, giftcards, esims, flights, cards, crypto, push: a small interface from PRD §6, a **fake**
   adapter that can be made to return all three outcomes, and a factory. Email gets a real SMTP
   adapter and a fake. No other real vendor adapters.
6. **Modules:** the registry and a skeleton for all of them (CONTRACTS §7), each with an empty
   router. Add the public functions of CONTRACTS §8 and §9 as typed stubs that throw
   `AppError('INTERNAL_ERROR', 'Not implemented')`.
7. **Webhooks module, fully implemented:** ARCHITECTURE §9, the `webhooks` processor that
   dispatches to module handlers, and `alertOps` after 3 failed attempts.
8. **`app.ts`, `server.ts`, `worker.ts`:** Helmet, CORS, compression, cookies, raw webhook routes
   before `express.json()` (small body limit), request logs without bodies, `GET /health`
   (database and Redis), registry mounting, graceful shutdown of HTTP, sockets, queues, Prisma and Redis.

## Not yours

Auth flows, wallet logic, any other business logic, real vendor integrations, `package.json`,
the lockfile, the Prisma schema, `src/config`.

## Done when

- `typecheck`, `lint`, `build` and unit tests pass. Integration tests are written, and run if you
  have Postgres and Redis; say which ran.
- Unknown route returns the error envelope with `NOT_FOUND`; `/health` returns 200.
- Idempotency: replay works; in-flight and changed-body requests get the two `409`s.
- Five wrong PINs give `PIN_LOCKED`.
- Webhooks: bad signature `401`; a duplicate is acknowledged and not reprocessed.

## Your handoff is the manual for every later agent

In `docs/handoff/platform-core.md`, besides the template, show briefly how to: add a route, a
validated request, a money route, a job, a recurring job, a webhook handler, a provider method
and a test.

## Deliver

`platform-core.patch`, with commits like:

1. `feat(server/common): errors, response envelope and utilities`
2. `feat(server/common): auth, PIN, rate limit, idempotency and gating middleware`
3. `feat(server/queues): BullMQ helpers and socket emitter`
4. `feat(server/providers): provider interfaces and fake adapters`
5. `feat(server/modules): module registry, skeletons and webhook pipeline`
6. `feat(server): app, server and worker entry points`
7. `docs(server/platform-core): add handoff and continue notes`
