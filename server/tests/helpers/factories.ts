import { randomBytes, randomUUID } from 'node:crypto';
import argon2 from 'argon2';
import { signAccessToken } from '../../src/common/utils/jwt';
import { env } from '../../src/config/env';
import { prisma } from '../../src/config/prisma';
import { redis } from '../../src/config/redis';
import {
  Prisma,
  type Role,
  type User,
} from '../../src/generated/prisma/client';

// Cheap argon2id parameters: the tests check behaviour, not hashing cost.
const FAST = {
  type: argon2.argon2id,
  memoryCost: 1024,
  timeCost: 1,
  parallelism: 1,
} as const;

export const hashForTest = (value: string) => argon2.hash(value, FAST);

type UserOverrides = Partial<{
  role: Role;
  kycTier: number;
  isSuspended: boolean;
  isReviewSandbox: boolean;
  deletedAt: Date;
  pin: string;
}>;

/** A unique user. Every test makes its own, so test files can run side by side. */
export async function createUser(overrides: UserOverrides = {}): Promise<User> {
  const id = randomBytes(6).toString('hex');
  const { pin, ...fields } = overrides;
  return prisma.user.create({
    data: {
      email: `t-${id}@example.test`,
      username: `u${id}`,
      phone: `+2348${String(Math.floor(Math.random() * 1e9)).padStart(9, '0')}`,
      firstName: 'Test',
      lastName: 'User',
      passwordHash: 'not-a-real-hash',
      referralCode: `R${id}`,
      emailVerifiedAt: new Date(),
      ...(pin ? { pinHash: await hashForTest(pin) } : {}),
      ...fields,
    },
  });
}

/** Opens a live session in Redis and returns a matching access token. */
export async function signIn(
  user: Pick<User, 'id' | 'role'>
): Promise<{ token: string; sessionId: string }> {
  const sessionId = randomUUID();
  await redis.set(`session:${sessionId}`, '1', 'EX', 900);
  return {
    token: signAccessToken({ sub: user.id, role: user.role, sid: sessionId }),
    sessionId,
  };
}

/**
 * Empties every table the app owns. Needed because the ledger is append-only: a trigger blocks
 * DELETE on ledger_entries, so a user with a wallet history cannot be deleted row by row.
 * TRUNCATE does not fire that trigger, and CASCADE follows the foreign keys.
 *
 * It wipes the whole test database, not one user's rows. That is safe only because test files run
 * one at a time (`fileParallelism: false` in vitest.config.ts) and each file makes its own data.
 * Tables come from the catalog, so a table added later is cleaned without editing this file.
 * Refuses to run outside NODE_ENV=test or against a database whose name does not contain "test".
 */
export async function truncateAll(): Promise<void> {
  const database = new URL(env.DATABASE_URL).pathname.slice(1);
  if (env.NODE_ENV !== 'test' || !/test/i.test(database)) {
    throw new Error(
      `Refusing to truncate "${database}": only a test database may be wiped`
    );
  }
  const rows = await prisma.$queryRaw<{ tablename: string }[]>`
    SELECT tablename FROM pg_tables
    WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`;
  if (rows.length === 0) return;
  const tables = rows
    .map(({ tablename }) => `"${tablename.replaceAll('"', '""')}"`)
    .join(', ');
  await prisma.$executeRaw(
    Prisma.sql`TRUNCATE TABLE ${Prisma.raw(tables)} RESTART IDENTITY CASCADE`
  );
}

/**
 * Cleans up after a test file. `ids` only says whether the file created anything: the cleanup is
 * a `truncateAll()`, because a user with ledger entries cannot be deleted (see `truncateAll`).
 */
export async function deleteUsers(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  await truncateAll();
}
