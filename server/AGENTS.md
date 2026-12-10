# Wallecta server: start here

Express 5 + TypeScript + PostgreSQL (Prisma 7) + Redis + **BullMQ**. Modular monolith.

1. Read [`ARCHITECTURE.md`](ARCHITECTURE.md), [`docs/CONTRACTS.md`](docs/CONTRACTS.md) and
   [`docs/DECISIONS.md`](docs/DECISIONS.md) before writing code.
2. Find your task in `docs/tasks/` or from the owner. Read your area's files in `docs/continue/`
   and `docs/handoff/`, and the handoffs of what you depend on.
3. Before you stop, finished or not, write `docs/handoff/<area>.md` and `docs/continue/<area>.md`.
4. Deliver a `git format-patch` file with Conventional Commit messages.

Rules that are broken most often:

- Money moves only through the wallet module, with `Prisma.Decimal`.
- A vendor timeout is `pending`, never a refund.
- BullMQ, not Agenda. PostgreSQL, not Mongo.
- Import other modules through their `index.ts` only.
- Never edit files your task does not own.
