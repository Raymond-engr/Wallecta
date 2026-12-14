import { randomBytes, randomUUID } from 'node:crypto';
import argon2 from 'argon2';
import { signAccessToken } from '../../src/common/utils/jwt';
import { prisma } from '../../src/config/prisma';
import { redis } from '../../src/config/redis';
import type { Role, User } from '../../src/generated/prisma/client';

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

export async function deleteUsers(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  // Foreign keys are Restrict: dependants go first.
  await prisma.auditLog.deleteMany({ where: { actorId: { in: ids } } });
  await prisma.idempotencyKey.deleteMany({ where: { userId: { in: ids } } });
  await prisma.transaction.deleteMany({ where: { userId: { in: ids } } });
  await prisma.user.deleteMany({ where: { id: { in: ids } } });
}
