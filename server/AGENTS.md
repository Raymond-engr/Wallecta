# Wallecta server: start here

Express 5 + TypeScript + PostgreSQL (Prisma 7) + Redis + **BullMQ**. Modular monolith.

1. Read [`ARCHITECTURE.md`](ARCHITECTURE.md), [`docs/PROJECT_CONTEXT.md`](docs/PROJECT_CONTEXT.md),
   [`docs/CONTRACTS.md`](docs/CONTRACTS.md) and [`docs/DECISIONS.md`](docs/DECISIONS.md) before writing code.
2. Open [`docs/tasks/README.md`](docs/tasks/README.md): it lists every area, its brief and its order.
   Read your area's files in `docs/continue/` and `docs/handoff/`, and the handoffs of what you depend on.
3. Before you stop, finished or not, write `docs/handoff/<area>.md` and `docs/continue/<area>.md`.
4. Deliver a `git format-patch` file with Conventional Commit messages, based on `staging`.

Also: [`BACKEND_PROGRESS.md`](BACKEND_PROGRESS.md) (master checklist, integrator only),
[`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md), [`docs/PRISMA_POSTGRES_GUIDE.md`](docs/PRISMA_POSTGRES_GUIDE.md).

Rules that are broken most often:

- Money moves only through the wallet module, with `Prisma.Decimal`.
- A vendor timeout is `pending`, never a refund.
- BullMQ, not Agenda. PostgreSQL, not Mongo.
- Import other modules through their `index.ts` only.
- Never edit files your task does not own.
- Vendor docs beat the PRD: verify before you build an adapter.
