# Continue: platform-followups

Status: complete
Base commit: `ea79b9b` (`origin/staging`) · Last updated: 2026-12-16

## Start here

Apply `platform-followups.patch` on top of `origin/staging` (`git am --keep-cr`, or `git apply` for the combined diff). Then run `npm ci`, `npm run typecheck`, `npm run lint`, `npm run lint:selftest`, `npm run build` and `npm test`, with `TEST_DATABASE_URL` and `TEST_REDIS_URL` set against a database built by `npx prisma migrate deploy`, so the integration tests run instead of skipping. Then open `docs/handoff/platform-followups.md` and answer its "Open questions".

## Remaining

- [ ] Let CI run once on GitHub. Done when the "Apply migrations" step (`prisma migrate deploy`) is green and `npm test` shows no skipped files. It could not be run in the sandbox that built this work (the Prisma schema engine cannot be downloaded there).
- [ ] Answer the four open questions in the handoff (FX direction, fail-closed pricing in production, minimum airtime, Tier 0 per day or lifetime).
- [ ] The integrator applies the "Requests" in the handoff to files this task does not own (platform-core handoff and continue, CONTRACTS, DEPLOYMENT, tasks README, the frontend contract).
- [ ] Before launch, set `pricing.fx.*` and `pricing.markups.*` in the admin. The seed does not create them in production, so `getFxRate` and `getMarkup` throw until then.

## Half-done

- `beginProviderCall`, `requestBankPayout`, `createTicket` and `renderReceiptPdf` are typed stubs by design. Their owners (wallet, comms) replace the bodies and keep the signatures.
- `getStorageProvider` has no consumer yet; the kyc module is the first. It is not re-exported from `providers/index.ts`.
- Only `esim` has a seeded markup placeholder. Other modules ask for their own category when they need one (`getMarkup('<category>')` needs a `pricing.markups.<category>` row).

## Gotchas

- **Test cleanup truncates the whole test database.** `deleteUsers(ids)` calls `truncateAll()` because the ledger trigger blocks `DELETE`. This is safe only while `fileParallelism` is `false` in `vitest.config.ts`. A test that needs rows to survive a file boundary must recreate them in `beforeAll`.
- `truncateAll()` refuses unless `NODE_ENV=test` and the database name contains "test". A custom test database name without "test" will make every integration file fail in `afterAll` with that message.
- Without the Prisma schema engine (blocked hosts), build the test database with `psql -f prisma/migrations/*/migration.sql`. `PRISMA_SCHEMA_ENGINE_BINARY=/bin/true` is enough for `generate`, `validate` and `npm run build`, not for `migrate`.
- The takeover tests move a key's `updatedAt` back by 61 seconds with a direct `prisma.idempotencyKey.update`; Prisma accepts an explicit `updatedAt`. They rely on a slow first handler run (`slowFirstMs`, `delayMs` in the request body of `tests/helpers/pay-app.ts`), so do not shorten those delays below about 500 ms without checking the timing.
- A `StorageProvider` method must return a rejected promise, never throw synchronously (the memory adapter wraps its work for this). A new adapter should pass the shared contract in `providers/storage/__tests__/storage.test.ts`.
- ESLint caps files at 300 lines (`max-lines`, warning). Test files that grow past it are split, as `idempotency.test.ts` and `idempotency-retries.test.ts` are.
- Settings JSON in the pricing helper rejects JSON numbers on purpose: `"1500.00"`, not `1500`.
