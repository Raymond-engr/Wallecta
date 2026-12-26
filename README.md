# Wallecta

A Nigeria-first wallet for everyday digital services: airtime and data, electricity and TV, betting
top-ups and exam pins, gift cards, travel eSIMs, flights, virtual cards and (on the main site only)
crypto. One Naira wallet pays for all of it.

Two surfaces from one codebase: `wallecta.com` (everything) and `app.wallecta.com` (the store-safe
companion, no crypto). A mobile app comes later.

## Where the project is (2026-12-24)

| Part | Status |
|---|---|
| **Frontend** (`client/`, Next.js 16) | Landing page, sign up and login, dashboard, wallet, airtime, gift cards, crypto, transactions, referrals, profile, settings, support and the 404 page are built from Figma, running on stub data. The API contract for auth, users, account and config is in `client/src/contract/` and the legal pages are drafted (`client/docs/LEGAL_REVIEW.md`). |
| **Backend foundation** (`server/`) | Done: PostgreSQL schema (Prisma 7), config, validation, CI, migrations. |
| **Backend platform** | Done: errors, auth middleware, PIN, rate limits, idempotency, queues (BullMQ), WebSockets, webhooks, provider adapters (fake mode). |
| **Wallet** | Done: ledger, funding, withdrawals, P2P, referral bonus, settlement sweeper. Paystack test-mode run still to do. |
| **Identity** (auth, users) | Done: register, verify, login, refresh, PIN, profile, beneficiaries, account deletion. |
| **Comms** (notifications, receipts, support) | Done. |
| **Integration cleanup** | Next: closes the requests the finished areas left, plus change-password and referrals. |
| **Bills, KYC, eSIMs, gift cards** | Phase 1, not started. |
| **Flights, virtual cards, crypto** | Phase 2, not started. |
| **Admin** | Not started (some admin routes exist inside wallet and support). |

The live checklist is [`server/BACKEND_PROGRESS.md`](server/BACKEND_PROGRESS.md).

## Not ready to launch until

- The legal structure for holding customer balances is settled with a lawyer (gate L-01 in [`server/docs/DECISIONS.md`](server/docs/DECISIONS.md)).
- CAC registration is done and the vendor accounts exist (Paystack, VTU.ng, Fleexa, Tiqwa, Maplerad, Yellow Card, an identity-check provider).
- Every vendor passes its sandbox run and the legal pages are approved by a lawyer.

## Folders

| Folder | What it is |
|---|---|
| `client/` | Next.js 16 (App Router), TypeScript, Tailwind CSS v4, Redux Toolkit Query. |
| `server/` | Express 5, TypeScript, PostgreSQL (Prisma 7), Redis, BullMQ, Socket.IO. |
| `docs/handoff/` | Frontend page handoff notes. Backend notes are in `server/docs/`. |

## Run it

**Client**

```bash
cd client
cp .env.example .env.local
npm install
npm run dev        # http://localhost:3000
```

**Server** (needs Node 24 and Docker; full steps and a Windows guide are in
[`server/docs/PRISMA_POSTGRES_GUIDE.md`](server/docs/PRISMA_POSTGRES_GUIDE.md))

```bash
cd server
cp .env.example .env     # fill the secrets and SEED_* values
docker compose up -d     # PostgreSQL 17 and Redis 7
npm ci
npx prisma migrate dev
npm run db:seed
npm run dev
```

## Read next

- Working on the **frontend**: [`client/CONVENTIONS.md`](client/CONVENTIONS.md), [`CONTINUE.md`](CONTINUE.md), [`client/docs/CONTRACT_WIRING.md`](client/docs/CONTRACT_WIRING.md).
- Working on the **backend**, or picking it up as a new model: [`server/AGENTS.md`](server/AGENTS.md), then [`server/docs/PROJECT_CONTEXT.md`](server/docs/PROJECT_CONTEXT.md) and [`server/docs/tasks/README.md`](server/docs/tasks/README.md).
- Production setup and the launch checklist: [`server/docs/DEPLOYMENT.md`](server/docs/DEPLOYMENT.md).
