# Handoff: foundation

Status: complete. One step is left for the owner: create the first migration (commands in `../continue/foundation.md`).
Base commit: `9689162` (`origin/server`) · Last updated: 2026-12-11

## Purpose
Replaces the copied journal API with the Wallecta toolchain: TypeScript, lint, tests, CI, local services, the whole Prisma schema, a seed, and `src/config/*` (validated env, feature flags, logger, Prisma and Redis clients). Nothing here has behaviour of its own; every other area builds on it.

## Public interface
Everything is in `src/config/`, named exports only (CONTRACTS section 2).

- `env` (`env.ts`): the validated environment, keyed by the variable names (`env.PORT`, `env.JWT_ACCESS_SECRET`). `CORS_ORIGINS` is `string[]`, numbers are numbers, flags are booleans, `COOKIE_DOMAIN` and every optional vendor key are `string | undefined`. `ENCRYPTION_KEY` and `BLIND_INDEX_KEY` stay base64 strings (checked to decode to 32 bytes). Importing it with a bad configuration prints every problem to stderr, never a value, and calls `process.exit(1)`. It does not throw.
- `features`, `FeatureName` (`features.ts`): `{ dedicatedVirtualAccounts, autoBankPayouts, virtualCards, cryptoRamp }`, all booleans.
- `logger` (`logger.ts`): winston. JSON in production, readable in development, silent when `NODE_ENV=test`. Redacts by key name at any depth (list in `log-redaction.ts`).
- `prisma`, `Tx`, `disconnectPrisma()` (`prisma.ts`): `PrismaClient` over `@prisma/adapter-pg`. `Tx` is `Prisma.TransactionClient`. Connects on first query.
- `redis`, `createRedisConnection()`, `disconnectRedis()` (`redis.ts`): shared ioredis client; `createRedisConnection()` returns a new one with `maxRetriesPerRequest: null` that the caller closes. `disconnectRedis()` closes the shared client and returns once the socket is closed.

Import the generated client from `src/generated/prisma/client` (for example `Prisma.Decimal`, enums). It is git-ignored; `npm ci` and `npm run build` regenerate it.

Also in `src/config/` but not part of the contract: `env.schema.ts` (`parseEnv`, used by `env.ts` and by tests) and `log-redaction.ts` (`redact`, `isSensitiveKey`).

## HTTP endpoints
None.

## Data
All 23 tables and 32 enums of CONTRACTS section 12, in `prisma/schema/` (one file per owning area, plus `base.prisma` and `platform.prisma`). Conventions: ids are uuid v7 (`@default(uuid(7))`), timestamps `timestamptz(3)`, money `Decimal(18,2)`, crypto `Decimal(24,8)`, tables and columns snake_case through `@map`, every foreign key indexed, every relation `onDelete: Restrict`. `LedgerEntry` and `AuditLog` have no `updatedAt`.

Encrypted columns are named with an `Encrypted` suffix. Plaintext never goes in them.

| Column | Companion |
|---|---|
| `KycVerification.idNumberEncrypted` | `idNumberHash` (blind index) |
| `BillOrder.tokenEncrypted` | |
| `GiftCardOrder.codeEncrypted`, `pinEncrypted` | `codeHash` (blind index) |
| `FlightBooking.passengersEncrypted` | |
| `IdempotencyKey.responseBodyEncrypted` | |

`prisma/sql/constraints.sql` (applied by hand, see Requests): a partial unique index on `(id_type, id_number_hash)` where `status = 'VERIFIED'`; `CHECK >= 0` on the four wallet balances; a partial unique index on `code_hash` where `direction = 'SELL' AND status <> 'FAILED'`. Added on 2026-12-15 (owner decision Q8): `email` and `username` must equal their lowercase; `amount > 0` on ledger entries; and a trigger (`ledger_entries_append_only`) that rejects `UPDATE` and `DELETE` on `ledger_entries` unless the session sets `wallecta.allow_ledger_mutation = 'on'` (tests clean up with `TRUNCATE`, which the trigger does not see).

No migration is committed (see Verified / not verified).

`prisma/seed.ts` (`npm run db:seed`) creates only what is missing, so a second run changes nothing and never overwrites an admin's edits:

| SystemSetting key | Value (decimal strings, fractions for rates) |
|---|---|
| `wallet.autoPayoutLimitNgn` | `"200000.00"` |
| `flights.domesticMarkupNgn` | `"4000.00"` |
| `flights.internationalMarkupRate` | `"0.03"` |
| `flights.internationalMarkupCapNgn` | `"25000.00"` |
| `kyc.dailyLimitsNgn` | `{ "0": "50000.00", "1": "500000.00", "2": "5000000.00" }` |
| `referral.bonusRateOfMargin` | `"0.20"` (share of `profitSpreadNgn`, changed from 0.005 on 2026-12-15) |

Accounts: a `SUPER_ADMIN` (username `admin`, tier 0, no PIN) and the review sandbox user (username `reviewer`, tier 2, `isReviewSandbox`, PIN set) with NGN 250,000. Both get a wallet. The reviewer balance is backed by transaction `WLT-00000000-SEED01` and one ledger entry, so ledger and cached balance agree. Four gift card rates named `... (sample)` are created outside production only.

## Queues, jobs, events, webhooks
None.

## Config
Reads every variable in CONTRACTS section 3, only in `src/config/env.ts` (and `prisma.config.ts`, which cannot import it). `.env.example` has all 53, grouped. Requirements beyond the contract table:

- `NODE_ENV=test`: `TEST_DATABASE_URL` and `TEST_REDIS_URL` are required and become `env.DATABASE_URL` and `env.REDIS_URL`; the normal pair is then not needed. Tests cannot reach development data.
- `PROVIDERS_MODE=fake` is refused when `NODE_ENV=production`.
- Live mode requires SMTP, Paystack, VTU, Reloadly, Fleexa, Tiqwa, `KYC_PROVIDER` and that provider's pair; Maplerad only with `FEATURE_VIRTUAL_CARDS`; Yellow Card only with `FEATURE_CRYPTO_RAMP`.
- `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` are set together or not at all. `ENCRYPTION_KEY` and `BLIND_INDEX_KEY` must differ. A blank value counts as unset.
- The seed needs the five `SEED_*` variables; it checks them itself.

## Rules that must not be broken
- Only `src/config/env.ts` reads `process.env` (plus `prisma.config.ts` and tests).
- Never read `event.params` from Prisma's query event, never log request bodies or headers without going through `logger` (it redacts), and never put a secret in an error message.
- Redaction is by key name. `code` is deliberately not redacted (error codes use it), so a gift card code must be logged, if ever, under `cardCode`. `pin`, `otp`, `token`, `password`, `secret`, `authorization`, `cookie`, `nin`, `bvn`, `pan`, `cvv`, `idNumber` and anything ending in `Encrypted` are.
- Another module is imported only through its `index.ts`. `npm run lint` enforces this, and also that `modules/index.ts` is loaded only by `app.ts`, `server.ts` and `worker.ts`, and that `common`, `config`, `providers`, `queues` and `sockets` import no module. Tests may import the registry.
- Never edit an applied migration. Never hand-edit `src/generated/`.
- `prisma/seed.ts` writes a wallet balance directly because the wallet module does not exist yet. It is the only code outside the wallet module that may.

## Decisions
- **Base branch.** `server/AGENTS.md` and the task files exist only on `origin/server` (two docs commits ahead of `main`), so the work is based on `9689162` and the patch is `origin/server..HEAD`. If those docs have since landed on `main`, it applies there as is.
- **Test database.** `TEST_*` replace the normal URLs under `NODE_ENV=test` instead of sitting beside them; the safest reading of "test ones only for tests".
- **Key types.** The env keeps the two keys as base64 strings, as written in CONTRACTS, so `crypto.ts` decodes them.
- **`...Encrypted` names.** CONTRACTS writes `idNumber*enc`; the suffix makes ciphertext columns impossible to mistake for plaintext, and matches the PRD's `idNumberEncrypted`, `codeEncrypted`.
- **`Restrict` everywhere,** including `PushToken` and `Notification`: accounts are anonymised, never deleted, so nothing should cascade.
- **`OrderStatus`** is shared by gift card, eSIM and flight orders, so it lives in `platform.prisma`.
- **`FlightBooking.departureDate` and `returnDate`** are timestamps, not dates, because a flight has a time.
- **Setting keys and shapes** (table above) are mine; the contract only says what to seed. `kyc.dailyLimitsNgn["0"]` is the tier 0 funding limit, per day, pending D-11.
- **Sample gift card rates** carry `(sample)` in the brand and are skipped in production. The reviewer account is created in production too (the stores need it).
- **Lint rule.** `eslint-rules/module-boundaries.mjs` resolves the real path instead of matching text, so a folder that shares a module's name is not flagged. `npm run lint:selftest` (28 cases) guards it and runs in CI.
- **Vitest.** `tests/setup.ts` is used when it exists and skipped when it does not, so the config tests run before platform-core lands. Files run one at a time (suites share one database and Redis) and the test timeout is 20 s.
- **Versions.** `prisma` and `@prisma/*` are exact at 7.10.1 (`latest` is an 8.x). `@types/nodemailer` is 8.x because it is the newest published; nodemailer 10 ships no types.
- **Line endings.** `.gitattributes` forces LF. The deleted legacy files were CRLF and are removed as they were, so apply the patch with `git am --keep-cr`.
- **Query logging** is on only at `LOG_LEVEL=debug` and prints SQL with `$1` placeholders and the duration.
- **CI** applies migrations when `prisma/migrations` exists; until then it runs `prisma db push` and `constraints.sql`, so database tests can run. Remove that branch once migrations are committed.

## Verified / not verified
Run and passing, in a fresh worktree with no `.env` and the CI variables: `npm ci` (including `postinstall`), `prisma validate`, `prisma generate`, `typecheck`, `lint`, `lint:selftest`, `npm test` (68 tests), `npm run build`, and the compiled `dist/config` booting under plain Node. A missing environment prints all nine problems and exits 1; production with fake providers is refused; the logger redacts nested keys in both modes; Prisma debug logs hold no values; Redis connects and closes. No Mongo or Agenda text is left outside Markdown. The lint rule was also shown to fire on a real violating import in a temporary module (then removed).

Against PostgreSQL 16 and Redis 7 installed locally: the seed ran twice (same ids, balance not credited twice, ledger sum equals cached balance), ran in production mode (no sample rates), and failed cleanly with a missing variable; `constraints.sql` applied cleanly and each constraint rejected what it should and allowed what it should (a REJECTED duplicate ID, a BUY with a sold code, a re-sell after FAILED).

Not verified:
- **No migration was created and the real Prisma CLI never ran a migration.** `binaries.prisma.sh` is unreachable where this was written, so `prisma migrate dev` could not download the schema engine. The tables used for the seed and constraint checks came from a throwaway script that emits Postgres DDL from the schema definitions, not from Prisma. Its column names come from the same `@map` rules, but a real migration may differ in small ways (index names, defaults). Re-check the seed after the real migration.
- Whether a later `migrate dev` treats the two partial unique indexes as drift. Read its SQL before applying it.
- Node 24 (the sandbox has 22.23, so `npm` printed an engines warning), PostgreSQL 17, Docker, `docker compose up`, and the workflow on GitHub. The YAML parses; that is all.
- `npm run dev` and `start`: nothing to start until platform-core.

## Requests
- **Owner:** create and commit the first migration (`../continue/foundation.md`), then delete the `db push` branch of the "Apply schema" step in `.github/workflows/server-ci.yml`.
- **platform-core:** `tests/setup.ts` must put every required variable in `process.env` before anything imports `src/config/env`, including `TEST_DATABASE_URL` and `TEST_REDIS_URL` (it is the only test-time source of the database URL), and a valid pair of keys. `dotenv` never overrides what is already set. A dynamic `import()` in this package needs an explicit `.js` extension under `nodenext` (`import('../env.js')`); static imports do not.
- **wallet:** the seeded ledger entry uses idempotency key `seed-opening-balance:<transactionId>:AVAILABLE:CREDIT` and category `ADJUSTMENT`. Do not rewrite it.

## Decisions made by the owner (2026-12-15)
1. Tier 0 limit: NGN 50,000 **per day**, as seeded.
2. `CryptoTrade.transactionId` is now nullable (unique when set); a quote can exist before any `Transaction`.
3. The three extra constraints were accepted and added to `prisma/sql/constraints.sql`.
4. The seeded admin stays, but registration must reserve names like `admin` (see CONTRACTS, reserved usernames), and the admin must be hidden from P2P lookup.
5. `Transaction.idempotencyKey` (nullable, unique with `userId`) was added so a retried money request finds its own transaction (see DECISIONS D-17).
6. Added later the same day: `Transaction.costNgn` (default 0) and `Transaction.pricingSnapshot` (JSON), and `CryptoTrade.pricingSnapshot`, so revenue is stored at execution time (decisions D-25, D-26). If the first migration was already created, add these with `npx prisma migrate dev --name wallet_cost_and_pricing_snapshot`.
7. Still open and harmless: `vitest.config.ts` prints one ESM warning; renaming to `.mts` removes it. A later task may do it.

## File map
- `package.json`, `package-lock.json`, `.nvmrc`: Node >=24, pinned dependencies, scripts.
- `tsconfig.json`, `tsconfig.build.json`: typecheck (everything) and build (`src` without tests).
- `eslint.config.mjs`, `eslint-rules/module-boundaries.mjs`, `eslint-rules/selftest.mjs`: lint config, the import-boundary rule, and its 28-case self-test.
- `vitest.config.ts`: test discovery and settings.
- `.prettierrc`, `.prettierignore`, `.gitignore`, `.gitattributes`: formatting, ignores, LF.
- `.env.example`: every variable, grouped and commented.
- `docker-compose.yml`, `docker/initdb/01-create-test-database.sql`: local PostgreSQL 17 and Redis 7, plus `wallecta_test`.
- `README.md`: setup, scripts, layout.
- `prisma.config.ts`: schema folder, migrations path, seed command, database URL.
- `prisma/schema/*.prisma`: `base` (generator, datasource), `users`, `notifications`, `kyc`, `wallet`, `bills`, `giftcards`, `esims`, `flights`, `cards`, `crypto`, `support`, `platform`.
- `prisma/sql/constraints.sql`: the three constraints Prisma cannot express.
- `prisma/seed.ts`: idempotent seed.
- `src/config/env.schema.ts`, `env.ts`: parsing and the exported `env`.
- `src/config/features.ts`, `logger.ts`, `log-redaction.ts`, `prisma.ts`, `redis.ts`: the rest of the config surface.
- `src/config/__tests__/env.test.ts`, `log-redaction.test.ts`: 68 tests.
- `../.github/workflows/server-ci.yml` (repo root): the CI workflow.
