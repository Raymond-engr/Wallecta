# Task A: foundation (clean up, move to PostgreSQL and Prisma)

Area name: `foundation`. You are one of two agents working at the same time.

**Before anything:** read `server/AGENTS.md`, `server/ARCHITECTURE.md`, `server/docs/CONTRACTS.md`,
`server/docs/DECISIONS.md`, and the attached `Wallecta_Backend_PRD.docx` (never commit it: public repo).

## Goal

Turn `server/` into a clean base for a PostgreSQL + Prisma + BullMQ modular monolith.

Today it is a copy of a university journal API (MongoDB, Agenda) that imports folders which do not
exist and cannot compile. **None of its domain code survives.** The other agent salvages the useful
ideas from git history (commit `6827b1c`), so delete freely.

You own only the paths listed for `foundation` in CONTRACTS §1. Do **not** create anything under
`src/common`, `src/modules`, `src/providers`, `src/queues`, `src/sockets`, or `src/{app,server,worker}.ts`.

## 1. Remove

- `server/src/**`, `server/swagger.yaml`, `server/.gitkeep`
- Rewrite from scratch: `package.json`, `package-lock.json`, `tsconfig.json`, `eslint.config.mjs`,
  `.env.example`, `.gitignore`
- Keep the settings in `.prettierrc` (convert to LF)

Many legacy files are committed with **CRLF** line endings. Remove them with `git rm` without
reformatting them first. Add `server/.gitattributes` containing `* text=auto eol=lf`.

## 2. Package

`wallecta-server`, private, `"type": "commonjs"`, `engines.node >=24`, `.nvmrc` = `24`.

Dependencies (versions checked on 10 Dec 2026):

```
@prisma/client 7.10.1 (exact)   @prisma/adapter-pg 7.10.1 (exact)
express ^5.3.0   zod ^4.6.7   bullmq ^6.7.0   ioredis ^6.1.1   argon2 ^0.45.1
jsonwebtoken ^9.0.3   winston ^3.19.0   helmet ^8.2.0   cors ^2.8.5   compression ^1.8.1
cookie-parser ^1.4.7   express-rate-limit ^8.7.0   rate-limit-redis ^6.0.2   socket.io ^4.8.4
@socket.io/redis-adapter ^8.3.0   @socket.io/redis-emitter ^5.1.0   axios ^1.9.0
nodemailer ^10   multer ^2   dotenv ^16.5.0
```

Dev:

```
prisma 7.10.1 (exact)   typescript ~6.0.3   tsx ^4   vitest ^5.1   supertest ^7
eslint ^10   @eslint/js ^10   typescript-eslint ^8.75   eslint-config-prettier ^10   prettier ^3
@types/ for node (^24), express (^5), cors, compression, cookie-parser, jsonwebtoken, multer,
nodemailer, supertest (only those not bundled)
```

Never install `prisma@latest` (it is an 8.0 RC) or `typescript@latest` (7.x).

Scripts: `dev`, `dev:worker` (tsx watch), `build` (generate + `tsc -p tsconfig.build.json`),
`start`, `start:worker`, `typecheck`, `lint`, `format`, `test`, `db:generate`, `db:migrate`,
`db:deploy`, `db:seed`, `postinstall` (`prisma generate`).

## 3. TypeScript and lint

- `tsconfig.json` (typecheck): `target es2023`, `module nodenext`, `strict`,
  `noUncheckedIndexedAccess`, `noFallthroughCasesInSwitch`, `types ["node"]`, `noEmit`; includes
  `src`, `tests`, `prisma`, and the config files.
- `tsconfig.build.json`: `rootDir src`, `outDir dist`, `src` only, excludes `__tests__`.
- ESLint flat config, type-aware: no floating or misused promises, no `any`, no `console`, no default
  exports (config files excepted), `max-lines` 300 as a warning.
- **A lint error when a file imports another module's internals** (ARCHITECTURE §4). Prove it fires
  with a temporary violating import; relative paths such as `../wallet/wallet.service` must be caught.

## 4. `src/config`

Exports exactly as CONTRACTS §2.

- `env.ts`: one Zod schema for every variable in CONTRACTS §3, with the conditional requirements.
  Loads `.env`. Refuses `PROVIDERS_MODE=fake` in production. Reports all problems at once, never values.
- `features.ts`: the four flags.
- `logger.ts`: JSON to stdout (readable in dev), redacting the keys in ARCHITECTURE §11 at any depth.
- `prisma.ts`: `PrismaClient` with `PrismaPg`; no query parameters in logs.
- `redis.ts`: ioredis; `createRedisConnection()` sets `maxRetriesPerRequest: null`.

## 5. Prisma

This generator setup was test-compiled with the versions above:

```prisma
// prisma/schema/base.prisma
generator client {
  provider     = "prisma-client"
  output       = "../../src/generated/prisma"
  moduleFormat = "cjs"
}
datasource db {
  provider = "postgresql"
}
```

- `prisma.config.ts` at `server/`: `import 'dotenv/config'`, `schema: 'prisma/schema'`, migrations
  path and seed command (`tsx prisma/seed.ts`), `datasource.url` from `DATABASE_URL` (must not
  crash `generate` when unset).
- One `.prisma` file per owner, **every model in CONTRACTS §12 now**, with relations (including the
  back-relations on `User`) and indexes. This is what lets module agents avoid migrations.
- Initial migration `foundation_init`, plus the `SQL:` constraints from CONTRACTS §12 as raw SQL.
  If you cannot reach a database or the schema engine, put the SQL in `prisma/sql/constraints.sql`
  and give the owner the exact commands in your handoff (`migrate dev --create-only`, append the
  SQL, `migrate dev`). Do not hand-write the table SQL.
- `seed.ts`, safe to run twice:
  - `SystemSetting` defaults: auto payout limit ₦200,000; domestic flight markup ₦4,000;
    international 3% capped at ₦25,000; KYC tier limits (PRD §4.2); referral rate.
  - A few `GiftCardRate` rows marked as sample data.
  - A super admin and a reviewer sandbox user (tier 2, `isReviewSandbox`, ₦250,000) from `SEED_*`.
    The balance needs a matching `LedgerEntry`, or the ledger invariant fails on day one.

## 6. Around the code

- `docker-compose.yml`: Postgres 17 and Redis 7 (`--maxmemory-policy noeviction --appendonly yes`).
- `vitest.config.ts`: `tests/**` and `src/**/__tests__/**`, `passWithNoTests`, and
  `setupFiles: ['./tests/setup.ts']` (`platform-core` creates that file).
- `.gitignore`: includes `src/generated`, `dist`, `.env`, `coverage`.
- `.env.example` with a short comment per group. `server/README.md` with setup commands.
- `.github/workflows/server-ci.yml`: only for `server/**`; Postgres and Redis services; install,
  generate, migrate, typecheck, lint, test, build.

## Done when

- `npm ci`, `prisma validate`, `prisma generate` and `typecheck` pass.
- No Mongo or Agenda reference is left outside the Markdown docs.
- A missing required env var stops the boot with a clear message.
- `docs/handoff/foundation.md` and `docs/continue/foundation.md` are written.

`dev` and `start` only work after `platform-core` is applied too.

## Deliver

`foundation.patch` via `git format-patch origin/main..HEAD --stdout`, with commits like:

1. `chore(server): remove copied journal API and Mongo tooling`
2. `chore(server): set up TypeScript, lint, tests and scripts`
3. `feat(server/config): validated env, flags, logger, Prisma and Redis clients`
4. `feat(server/db): add Prisma schema, constraints and seed`
5. `ci(server): add server checks`
6. `docs(server/foundation): add handoff and continue notes`
