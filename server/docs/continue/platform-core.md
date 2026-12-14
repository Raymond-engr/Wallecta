# Continue: platform-core

Status: complete
Base commit: `35fb411` (`origin/server`) · Last updated: 2026-12-12

## Start here

Apply `platform-core.patch` on top of `origin/server` (`git am --keep-cr`). Run `npm ci`, `npm run typecheck`, `npm run lint`, `npm run lint:selftest`, `npm run build` and `npm test`, with `TEST_DATABASE_URL` and `TEST_REDIS_URL` set against a migrated throwaway database so the integration tests run instead of skipping.

## Remaining

- [ ] Run the suite once on a database created by the real Prisma CLI (the sandbox could only build the tables from the schema files). Done when `npm test` shows no skipped files.
- [ ] Answer the open questions in the handoff (email verification in `requireAuth`, replaying 5xx, vendor webhook schemes, stub shapes).
- [ ] Update CONTRACTS with the additions listed under "Requests" in the handoff.

## Half-done

- The wallet, users, notifications and receipts functions are typed stubs by design. Their owners replace the bodies.
- Only Paystack has a webhook verifier. Only email has a real adapter. Every other `getXProvider()` throws in live mode until its module agent builds the adapter.
- `BRAND_COLOR` is a placeholder.

## Gotchas

- Integration tests create their own users and keys and clean them up. Never add a global `FLUSHDB` or `TRUNCATE`: test files run in parallel.
- Foundation's env reads `TEST_DATABASE_URL` and `TEST_REDIS_URL` under `NODE_ENV=test`. `tests/setup.ts` fills unreachable placeholders when they are unset, so the integration tests skip silently: check the skipped count.
- Foreign keys are Restrict. A test that creates a user must delete that user's audit logs, idempotency keys and transactions first (`deleteUsers` in `tests/helpers/factories.ts` does).
- Under `nodenext`, a dynamic `import()` needs the `.js` extension (`await import('../x/index.js')`). Static imports do not.
- Express 5: `req.query` is read-only, async handlers need no wrapper, and `req.body` is `undefined` when no body is sent (`validate` treats it as `{}`).
- With `vi.mock`, values the factory uses must come from `vi.hoisted`.
- A fake adapter must return a rejected promise, never throw synchronously. Use `control.lookup` and `control.outcome`.
- A BullMQ job id cannot contain `:`. Use `-`.
- The Prisma schema engine cannot be downloaded in some sandboxes. Run `PRISMA_SCHEMA_ENGINE_BINARY=/bin/true npm install` to get the client generated, and write test DDL by hand if `migrate` is unavailable.
