# Backend progress

The master checklist. **Only the integrator edits this file** (the owner, or one model given that
job), after a patch is merged and the checks pass. Agents keep their own `docs/handoff/<area>.md` and
`docs/continue/<area>.md`. Last reviewed: 2026-12-24.

## Phase 0: decisions and docs
- [x] Architecture rules, contracts, decisions, project context, deployment and Prisma guides
- [x] Task briefs for every area

## Phase 1: base
- [x] `foundation`: PostgreSQL + Prisma 7 schema, config, seed, CI ([handoff](docs/handoff/foundation.md))
- [x] First migration created and committed
- [x] `platform-core`: common code, queues, sockets, providers, registry, webhooks, app ([handoff](docs/handoff/platform-core.md))
- [x] `platform-followups`: idempotency retry safety, new stubs, pricing, storage, config endpoint ([handoff](docs/handoff/platform-followups.md))

## Phase 2: wave 1 (money and identity)
- [x] `wallet` ([handoff](docs/handoff/wallet.md); Paystack test-mode run still to do)
- [x] `identity` (auth, users) ([handoff](docs/handoff/identity.md))
- [x] `comms` (notifications, receipts, support) ([handoff](docs/handoff/comms.md))
- [ ] `integration-cleanup` (requests the wave 1 agents left for the integrator; frontend gaps)

## Phase 3: wave 2 (product, phase 1)
- [ ] `bills`
- [ ] `kyc`
- [ ] `esims`
- [ ] `giftcards`

## Phase 4: wave 3 (product, phase 2)
- [ ] `flights`
- [ ] `cards`
- [ ] `crypto`

## Phase 5: admin and hardening
- [ ] `admin`
- [ ] Frontend contract file synced for every module (auth, users, account, config done; see `docs/continue/contract-sync.md`)
- [ ] Ledger invariant job and reconciliation report
- [ ] Sandbox gate passed for every vendor (`docs/DEPLOYMENT.md` section 6)
- [ ] Launch gates L-01 to L-05 (`docs/DECISIONS.md`)

## Session log (newest first)
- 2026-12-24: integrator pass. Verified waves 0 and 1 against the briefs, wrote the auth, users, account and config contract for the frontend, legal pages, updated briefs and this checklist.
- 2026-12-15 (later): owner confirmed D-02 to D-09, referral bonus spend-only, pricing helper with snapshots, wallet ledger kept; schema gained `costNgn` and `pricingSnapshot`.
- 2026-12-15: decisions recorded, Prisma pinned back to 7.10.1, schema updated, briefs written.
