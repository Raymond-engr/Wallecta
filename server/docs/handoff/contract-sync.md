# Handoff: contract-sync (the integrator's work)

Status: partial (auth, users, account and config are done; see `../continue/contract-sync.md`)
Base commit: `7de3218` (`origin/staging`) · Last updated: 2026-12-24

## Purpose

Keep the frontend's API contract (`client/src/contract/`) identical to what the server really does, one module at a time, and keep
the shared docs (`CONTRACTS.md`, `DECISIONS.md`, tasks, progress) in step with what the module agents built.

## What exists

- `client/src/contract/`: `common.ts` (envelope, error codes and statuses, headers, money), `define.ts` (the `Endpoint` type and
  `BodyOf`, `QueryOf`, `DataOf`), one file per module (`auth.ts`, `users.ts`, `account.ts`, `config.ts`), `index.ts` (the `contract`
  object and `CONTRACT_MODULES`), `README.md` (rules for the frontend), `STATUS.md` (module table).
- `client/docs/CONTRACT_WIRING.md`: what the frontend changes, a mapping from today's calls to the real routes, the flows to build.
- `client/scripts/check-contract.ts`: every example parses against its own schemas. 24 endpoints, 0 problems on 2026-12-24.

## How a module is added to the contract (repeat for each)

1. Read the module's `docs/handoff/<area>.md`: the "HTTP endpoints" tables are the source. Do not read its code unless a table is unclear.
2. Create `client/src/contract/<module>.ts`. One `defineEndpoint` per route: method, path (relative to `/api/v1`), `auth`, `headers`,
   `body` and `query` as Zod, `successStatus`, `data` as Zod, `errors`, `notes` (everything that is not in the types), and a realistic `example`.
3. Register it in `index.ts` (`contract` and `CONTRACT_MODULES`) and `STATUS.md`.
4. Run `npx tsc -p` on the client and `npx tsx scripts/check-contract.ts`.
5. Add a row to the mapping table in `CONTRACT_WIRING.md` for every route the frontend already stubs, and list new gaps.
6. Tick the module in `BACKEND_PROGRESS.md`.

Rules that held so far: money is a decimal string; a `202` is not an error; the PIN is 4 digits and email codes are 6; a schema for
a request mirrors the server's schema exactly (same regex, same limits); examples use Nigerian sample data.

## Decisions

- The contract is TypeScript with Zod (the frontend already uses Zod 4), so forms, stubs and types share one source.
- The contract lives in the frontend repo area (`client/`) because the frontend developer has no access to `server/`.

## Verified / not verified

Verified: the contract compiles under the client's tsconfig and every example parses. Not verified: a live call against a running
server (see the conformance task in `continue/contract-sync.md`).

## Requests

None.

## Open questions

The owner decisions Q-01 to Q-17 in `DECISIONS.md`; those that change a response shape are noted in `continue/contract-sync.md`.
