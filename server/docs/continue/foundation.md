# Continue: foundation

Status: in progress (one step waiting for the owner)
Base commit: `9689162` (`origin/server`) · Last updated: 2026-12-15

## Start here
Create the first migration, on a machine that can reach `binaries.prisma.sh` (the sandbox this was written in could not):

```bash
cd server
cp .env.example .env                       # fill JWT_ACCESS_SECRET, ENCRYPTION_KEY, BLIND_INDEX_KEY, SEED_*
docker compose up -d
npx prisma migrate dev --create-only --name foundation_init
cat prisma/sql/constraints.sql >> prisma/migrations/*_foundation_init/migration.sql
npx prisma migrate dev                     # applies it; must create nothing further
NODE_ENV=test npx prisma migrate deploy    # the test database
npm run db:seed && npm run db:seed         # second run must report reviewerFundedNow: false
git add prisma/migrations
git commit -m "feat(server/db): add initial migration"
```

## Remaining
- [ ] Commit `prisma/migrations/<timestamp>_foundation_init/` and `migration_lock.toml`. Done when `npx prisma migrate dev` reports the database is in sync and creates nothing.
- [ ] If `migrate dev` wants to drop the two partial unique indexes (it may not recognise them), do not accept that SQL; keep `constraints.sql` as the source and tell the owner.
- [ ] Delete the `else` branch (the `db push` fallback) in the "Apply schema" step of `.github/workflows/server-ci.yml`. Done when CI passes with migrations only.
- [x] Open questions answered on 2026-12-15 (see the handoff). The schema, seed and `constraints.sql` already contain the answers, so the first migration includes them.
- [ ] CI applies `db push` plus `constraints.sql`; once the migration is committed, switch CI to `prisma migrate deploy` so the trigger and checks are exercised, and make test cleanup use `TRUNCATE` instead of `deleteMany` on `ledger_entries`.

## Half-done
Nothing is stubbed. The schema, seed and `constraints.sql` were exercised against PostgreSQL 16 using throwaway DDL (not Prisma's), so re-run the seed once the real migration is applied.

## Gotchas
- Node 24 is required (`engines`); on Node 22 `npm` only warns.
- Where the Prisma engine host is blocked, `PRISMA_SCHEMA_ENGINE_BINARY=/bin/true` lets `npm ci`, `prisma validate`, `prisma format` and `prisma generate` run (they do not need the engine). `migrate` still does.
- `prisma` and `@prisma/*` are exact 7.10.1 on purpose. Do not bump them to `latest` (8.x).
- `src/generated/` is ignored; a fresh clone has nothing to typecheck until `npm ci` or `npm run db:generate` has run.
- Apply the patch with `git am --keep-cr`: the deleted legacy files were CRLF.
- A dynamic `import('./x')` needs `./x.js` under `nodenext`.
- Importing `src/config/env` with a bad environment exits the process. In tests, set `process.env` first (see Requests).
