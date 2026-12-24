# Task: platform-followups (wave 0)

Area `platform-followups`. Small changes to shared code that the owner's decisions require. They
touch files other briefs call frozen, so this one task owns them all. Merge it before the modules.

Read `tasks/README.md` first. Owns: `src/common/**`, `src/providers/storage/**`, `src/config/env.schema.ts`,
`.env.example`, `prisma/seed.ts` (additions only), `src/modules/admin/config.*`, stubs in `src/modules/*/index.ts`,
`.github/workflows/server-ci.yml`, `tests/**`.

## Build

1. **Idempotency, decision D-17.** In `idempotency.middleware.ts`: do not store a `5xx` response and
   release the key instead; let a retry take over an `IN_PROGRESS` key older than 60 seconds (a
   conditional update on `updatedAt`, so two retries cannot both win); keep storing `2xx` and `4xx`.
   Update the doc comment. Add `getIdempotencyKey(req)` in `common/utils/idempotency.ts`. Tests for: 5xx
   released and retry re-runs, crashed key taken over, two concurrent takeovers (one wins), replay, mismatch.
2. **Stubs and types** (throw `Not implemented`, exported, typed per `CONTRACTS.md`): `beginProviderCall`,
   `requestBankPayout` and the `idempotencyKey`, `cost` and `pricingSnapshot` fields on `NewTransaction` in wallet,
   and `costNgn?` on the success case of `ProviderOutcome`; `createTicket` in
   support; `renderReceiptPdf` in receipts.
3. **`common/utils/reserved-usernames.ts`** with the list in decision D-16, plus an
   `isReservedUsername(name)` helper and tests.
4. **`common/utils/pricing.ts`** (decision D-25): `getFxRate(pair)` and `getMarkup(category)` reading
   `SystemSetting` keys `pricing.fx.USD_NGN` (`{ rate, spreadPercent }`, same for `GBP_NGN`, `EUR_NGN`)
   and `pricing.markups.<category>` (`{ type: 'FLAT' | 'PERCENT', value, cap? }`). Zod-validated,
   cached for 60 seconds. Each returns `{ value, snapshot }`: `value` is a `Prisma.Decimal`, `snapshot` is a plain
   JSON object with the rate, spread, markup, cap and the time they were read, ready to store as `pricingSnapshot`.
   Add sensible seed defaults (clearly marked as placeholders). Tests: snapshot content, cache expiry, bad setting rejected.
5. **`providers/storage`**: `StorageProvider { save(key, buffer), getAccessUrl(key), delete(key) }`, a
   local adapter that encrypts with AES-256-GCM (`KYC_STORAGE_KEY`) and writes under `KYC_STORAGE_DIR`
   (never inside a served folder; reject keys containing `..`), and an in-memory adapter for tests.
   Add the two env vars to `env.schema.ts` and `.env.example`.
6. **Env:** add `VTU_BASE_URL` and `VTU_WEBHOOK_SECRET` (required when live and bills are used).
7. **`GET /api/v1/config`**, public and cacheable for 60 seconds, in `modules/admin`: the four feature
   flags plus public limits (Tier 0 daily limit, minimum airtime). No user data.
8. **CI and tests:** once `prisma/migrations` exists, apply it with `prisma migrate deploy` instead of
   `db push`, and make test cleanup use `TRUNCATE ... CASCADE` (the ledger trigger blocks `DELETE`).
   Skip this item if the migration folder is not there yet and say so in `continue`.

## Done when

Checks pass, new tests cover items 1, 3, 4, 5 and 7, handoff and continue written.
