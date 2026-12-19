# PostgreSQL and Prisma for a MongoDB developer

Written for Raymond: Windows, PowerShell, new to SQL. All commands run from `...\wallecta\server`.

## 1. The mental model

| MongoDB / Mongoose | PostgreSQL / Prisma |
|---|---|
| Database, collection | Database, **table** |
| Document | **Row**. Every row has the same columns |
| Schema in code (optional rules) | Schema is **enforced by the database** and written in `prisma/schema/*.prisma` |
| `_id` ObjectId | `id` UUID (we use UUID v7) |
| `populate()` | `include` (a join) |
| Embedded sub-documents | A separate table linked by a **foreign key**, or a `Json` column when the shape is free |
| Add a field any time | Add a column through a **migration** |
| Unique index | `@unique` / `@@unique` (a database constraint) |
| Multi-document transaction (rare) | **Transactions are normal** and the main reason we use PostgreSQL |
| Floats for money (a mistake) | `Decimal`, always |

Why it matters here: a wallet must never lose or invent money. PostgreSQL lets us say "this
balance can never be negative", "this ledger row can never change" and "lock this wallet while I
change it", and the database enforces those even if our code has a bug.

## 2. Where things live

| Path | What it is |
|---|---|
| `prisma/schema/*.prisma` | The data model, one file per area. `base.prisma` has the generator and datasource. |
| `prisma/migrations/` | The history of every change to the database, as SQL files. Committed to git. |
| `prisma/sql/constraints.sql` | Rules Prisma cannot express (checks, partial indexes, a trigger). Added to the first migration by hand. |
| `prisma/seed.ts` | Creates settings, an admin and the demo account. Safe to run twice. |
| `src/generated/prisma/` | The typed client Prisma builds from the schema. **Not in git.** Rebuilt by `npm run db:generate`. |
| `prisma.config.ts` | Tells the Prisma tools where the schema and database are. |

You import the client from `src/generated/prisma/client` (never from `@prisma/client`), and use the
shared connection in `src/config/prisma.ts`.

## 3. Install what you need on Windows

You need PostgreSQL 17 and Redis 7 running locally.

**Easiest: Docker Desktop.** Install it, start it, then:

```powershell
docker compose up -d
```

That starts PostgreSQL (user, password and database all `wallecta`, plus a `wallecta_test`
database) and Redis. Check with `docker compose ps`; both should say `healthy`.

**Without Docker:** install PostgreSQL 17 from postgresql.org, then in pgAdmin or `psql` create a
user `wallecta` (password `wallecta`, allowed to create databases) and databases `wallecta` and
`wallecta_test`. Redis has no good native Windows build: use WSL (`sudo apt install redis-server`)
or Memurai. Start Redis with `maxmemory-policy noeviction`.

## 4. First-time setup, step by step

```powershell
Copy-Item .env.example .env
```

Open `.env`. Make three secrets (run the line three times, one for each):

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Put them in `JWT_ACCESS_SECRET`, `ENCRYPTION_KEY` and `BLIND_INDEX_KEY`. Fill the `SEED_*` values
(an admin email and password, a reviewer email, password and 4-digit PIN). **Keep `.env` out of git
and back it up: losing `ENCRYPTION_KEY` makes encrypted data unreadable.**

```powershell
npm ci
```

Create the first migration (this only writes the file), add the extra rules to it, then apply it:

```powershell
npx prisma migrate dev --create-only --name foundation_init
node -e "const fs=require('fs');const d=fs.readdirSync('prisma/migrations').find(x=>x.endsWith('_foundation_init'));fs.appendFileSync('prisma/migrations/'+d+'/migration.sql','\n'+fs.readFileSync('prisma/sql/constraints.sql','utf8'))"
npx prisma migrate dev
```

The last command must finish with "Your database is now in sync" and create nothing new. If it
offers to drop the two partial indexes, answer **no** and tell the agent working on foundation.

Now the test database, the seed, and the checks:

```powershell
$env:NODE_ENV='test'; npx prisma migrate deploy; Remove-Item Env:NODE_ENV
npm run db:seed
npm run db:seed
npm run typecheck
npm test
```

The second seed should say the reviewer was not funded again. Then commit `prisma/migrations`:

```powershell
git add prisma/migrations
git commit -m "feat(server/db): add initial migration"
```

If `npm ci` fails with "Argument url is missing" or "Prisma CLI Version 6.x", the wrong Prisma
is installed: `package.json` must say `"prisma": "7.10.1"` (exact).

## 5. Everyday work

**Change the data model**

1. Edit the area's `prisma/schema/<area>.prisma`.
2. `npx prisma migrate dev --name <area>_<what_changed>` creates and applies a migration.
3. `npm run db:generate` if your editor still shows old types.
4. Commit the schema file **and** the new folder in `prisma/migrations`.

Never edit a migration that was already applied or committed; add a new one. Only change your own
area's schema file (see `ARCHITECTURE.md`).

**Look at the data**

- `npx prisma studio` opens a browser table viewer (like Compass). Good for looking; edit data
  there only in development, and never touch `ledger_entries`.
- A SQL client such as pgAdmin, DBeaver or TablePlus, with `postgresql://wallecta:wallecta@localhost:5432/wallecta`.

**Start over in development** (deletes all data in the dev database):
`npx prisma migrate reset`, then `npm run db:seed`.

**Production** only ever runs `npx prisma migrate deploy`. It applies committed migrations and never
asks questions or resets anything.

## 6. Queries side by side

```ts
// Mongoose
const user = await User.findOne({ email }).populate('wallet');
await Wallet.updateOne({ userId }, { $inc: { balance: -amount } });

// Prisma
const user = await prisma.user.findUnique({ where: { email }, include: { wallet: true } });
const list = await prisma.transaction.findMany({
  where: { userId, status: 'SUCCESS' },
  orderBy: { createdAt: 'desc' },
  skip: 0,
  take: 20,
  select: { id: true, reference: true, amountNgn: true },   // only these columns
});
await prisma.user.update({ where: { id }, data: { isSuspended: true } });
```

- `findUnique` needs a unique field; `findFirst` and `findMany` take any filter.
- A missing record from `findUniqueOrThrow` throws error code `P2025`; a duplicate on a unique
  field throws `P2002`. The shared error handler already turns these into `NOT_FOUND` and `CONFLICT`.
- Raw SQL, when needed: `` prisma.$queryRaw`SELECT ...` `` (always the tagged template, never string concatenation).

## 7. Money, transactions and locks (the part that matters)

- **Money is `Prisma.Decimal`.** `0.1 + 0.2` is `0.30000000000000004` in JavaScript numbers; with
  Decimal it is `0.3`. Never use `number` for money. In JSON we send money as a string like `"1500.00"`.
- **A transaction** groups steps so they all happen or none do:

```ts
await prisma.$transaction(async (tx) => {
  // 1. lock the wallet row: nobody else can change it until we finish
  await tx.$queryRaw`SELECT id FROM wallets WHERE id = ${walletId}::uuid FOR UPDATE`;
  // 2. read the balance AFTER the lock, check it, write the ledger rows, update the balance
});
```

- **Why the lock:** two requests (a double click, two devices) read the same balance of 5,000 and
  each spends 5,000. The lock makes the second wait and see the real balance.
- Keep transactions **short**. Never call an outside service (a vendor API) inside one.
- Only the `wallet` module writes balances and the ledger. You will never do this by hand in other modules.

## 8. Words you will see

| Term | Meaning |
|---|---|
| Migration | A SQL file that moves the database from one shape to the next. |
| Constraint | A rule the database enforces (`NOT NULL`, unique, `CHECK balance >= 0`). |
| Index | A lookup structure that makes queries fast; costs a little on writes. |
| Foreign key | A column that must match an `id` in another table. We use `onDelete: Restrict` on money data. |
| Enum | A column limited to a fixed list of values, such as `TransactionStatus`. |
| Trigger | Code inside the database that runs on changes. We use one to stop edits to `ledger_entries`. |
| Shadow database | A temporary database `migrate dev` creates to check drift. Needs permission to create databases. |

## 9. Common errors

| You see | Meaning and fix |
|---|---|
| `P1012 Argument "url" is missing` | The CLI is Prisma 6. Install the pinned version (section 4). |
| `P1001 Can't reach database server` | PostgreSQL is not running. `docker compose up -d`. |
| `P2002 Unique constraint failed` | You inserted a duplicate of a unique value (email, reference). |
| `relation "users" does not exist` | The migration has not been applied to this database. |
| `Environment variable ... invalid` on start | `.env` is missing a value; the message lists every problem. |
| `ECONNREFUSED 127.0.0.1:6379` | Redis is not running. |
| Types missing from `src/generated/prisma` | Run `npm run db:generate`. |

## 10. Backups

`pg_dump -U wallecta -h localhost wallecta > backup.sql` makes a copy; `psql ... < backup.sql`
restores it. Production backups run daily and leave the server (see `DEPLOYMENT.md`).
