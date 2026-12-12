# Wallecta server

Express 5, PostgreSQL (Prisma 7), Redis, BullMQ. Read `AGENTS.md` first, then `ARCHITECTURE.md`.

## Run it locally

Needs Node 24 (`nvm use`) and Docker.

```bash
cp .env.example .env              # then fill JWT_ACCESS_SECRET, ENCRYPTION_KEY, BLIND_INDEX_KEY, SEED_*
docker compose up -d              # PostgreSQL 17 and Redis 7, plus a wallecta_test database
npm ci
npx prisma migrate dev            # applies prisma/migrations (see docs/handoff/foundation.md if there are none yet)
npm run db:seed                   # settings, an admin, the review sandbox account
npm run dev                       # needs the platform-core task applied
```

Generate the secrets with `openssl rand -base64 48` (JWT) and `openssl rand -base64 32` (each key).
A missing or invalid variable stops the boot and lists every problem, never the values.

## Scripts

| Script                                                      | Does                                                                |
| ----------------------------------------------------------- | ------------------------------------------------------------------- |
| `npm run dev`, `dev:worker`                                 | API and worker with reload                                          |
| `npm run build`, `start`, `start:worker`                    | Compile to `dist/`, run the compiled API or worker                  |
| `npm run typecheck`, `lint`, `test`                         | The three CI gates                                                  |
| `npm run lint:selftest`                                     | Checks the rule that stops one module importing another's internals |
| `npm run db:generate`, `db:migrate`, `db:deploy`, `db:seed` | Prisma client, dev migration, production migration, seed            |
| `npm run format`                                            | Prettier                                                            |

## Layout

- `src/config/` environment, feature flags, logger, Prisma and Redis clients. The only code that reads `process.env`.
- `prisma/schema/` one `.prisma` file per area. `prisma/sql/constraints.sql` holds what Prisma cannot express. `prisma/seed.ts` is idempotent.
- `src/generated/` is the Prisma client. It is generated, ignored by git, and rebuilt by `npm ci` and `npm run build`.
- `docs/` contracts, decisions, tasks, and the handoff and continue notes.

## Tests

`npm test` uses `TEST_DATABASE_URL` and `TEST_REDIS_URL` (the app never touches your development data under `NODE_ENV=test`). Apply the schema to the test database once: `NODE_ENV=test npx prisma migrate deploy`.
