import type { Role } from '../../generated/prisma/client';
import { prisma, type Tx } from '../../config/prisma';

/**
 * What the wallet needs to know about a user. Read-only. ARCHITECTURE section 4 says a module
 * reads another module's table only through its public functions; `users` exposes none that
 * carry these fields yet, so this one file reads them (see the handoff, Requests). When `users`
 * exports them, only this file changes.
 */
export type UserFacts = {
  id: string;
  role: Role;
  kycTier: number;
  isReviewSandbox: boolean;
  isSuspended: boolean;
  deleted: boolean;
  referredById: string | null;
};

type Db = Tx | typeof prisma;

export async function getUserFacts(
  userId: string,
  db: Db = prisma
): Promise<UserFacts | null> {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      role: true,
      kycTier: true,
      isReviewSandbox: true,
      isSuspended: true,
      deletedAt: true,
      referredById: true,
    },
  });
  if (!user) return null;
  const { deletedAt, ...rest } = user;
  return { ...rest, deleted: deletedAt !== null };
}

/** Who earns a referral bonus for this user's transaction, or null (none, suspended, deleted, sandbox). */
export async function getReferrerId(
  facts: UserFacts,
  db: Db = prisma
): Promise<string | null> {
  if (!facts.referredById || facts.isReviewSandbox) return null;
  const referrer = await getUserFacts(facts.referredById, db);
  if (!referrer) return null;
  if (referrer.isSuspended || referrer.deleted || referrer.isReviewSandbox)
    return null;
  return referrer.id;
}

/** Used only to match a Paystack customer to a user when the account was assigned later. */
export async function findUserIdByEmail(
  email: string,
  db: Db = prisma
): Promise<string | null> {
  const user = await db.user.findUnique({
    where: { email: email.trim().toLowerCase() },
    select: { id: true },
  });
  return user?.id ?? null;
}

export type DisplayName = { username: string; name: string };

/** Names for the other side of a transfer, shown in the app's history. */
export async function getDisplayNames(
  userIds: string[],
  db: Db = prisma
): Promise<Map<string, DisplayName>> {
  const unique = [...new Set(userIds)];
  if (unique.length === 0) return new Map();
  const users = await db.user.findMany({
    where: { id: { in: unique } },
    select: { id: true, username: true, firstName: true, lastName: true },
  });
  return new Map(
    users.map((u) => [
      u.id,
      { username: u.username, name: `${u.firstName} ${u.lastName}`.trim() },
    ])
  );
}
