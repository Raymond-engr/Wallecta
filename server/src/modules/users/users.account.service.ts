import { randomBytes } from 'node:crypto';
import argon2 from 'argon2';
import { AppError } from '../../common/errors';
import { keyedHash } from '../../common/utils/crypto';
import { writeAudit } from '../../common/utils/audit';
import { alertOps } from '../../common/utils/telegram';
import { env } from '../../config/env';
import { logger } from '../../config/logger';
import { prisma } from '../../config/prisma';
import { redis } from '../../config/redis';
import { getEmailProvider } from '../../providers';
import { enqueue, JOBS, QUEUES } from '../../queues';
import {
  renderAccountDeletionEmail,
  renderGenericEmail,
} from '../../templates';
import { forgetDevices, revokeAllSessions } from '../auth';
import { getBalances } from '../wallet';

// Account deletion (DECISIONS D-20), two ways in: signed in with the PIN and the word DELETE, or
// from an emailed single-use link plus the password. Both end in `deleteAccount`.

const LINK_MINUTES = 30;
const LINK_SECONDS = LINK_MINUTES * 60;
const MAX_PASSWORD_TRIES = 5;
// The page that reads the token from the query string and posts it to /account/deletion-confirm.
const CONFIRM_PATH = '/account/delete';

const recordKey = (hash: string) => `account-deletion:${hash}`;
const userKey = (userId: string) => `account-deletion:user:${userId}`;
const triesKey = (hash: string) => `account-deletion:tries:${hash}`;
const cooldownKey = (userId: string) => `account-deletion:cooldown:${userId}`;

const badLink = () =>
  new AppError(
    'VALIDATION_ERROR',
    'This link has expired or was already used',
    [{ field: 'token', message: 'Ask for a new link' }]
  );

export type DeletionOutcome = 'DELETED' | 'SANDBOX_RESET';

/**
 * Real accounts are scrubbed, never removed: the ledger keeps its rows (ARCHITECTURE section 12).
 * The tombstone values cannot collide with anything a person can type (`_`, `-` and `+` are
 * outside the username and phone formats), and they free the email, username and phone for reuse.
 */
function tombstone(userId: string) {
  const tag = userId.replaceAll('-', '');
  return {
    email: `deleted+${tag}@wallecta.invalid`,
    username: `deleted_${tag}`,
    phone: `deleted-${tag}`,
    firstName: 'Deleted',
    lastName: 'User',
    passwordHash: '!deleted',
    pinHash: null,
    pinFailedAttempts: 0,
    pinLockedUntil: null,
    dateOfBirth: null,
  };
}

/** Closing with money inside would strand it: the available, card-funded and locked money must be zero. */
async function assertNoBalance(userId: string): Promise<void> {
  const balances = await getBalances(userId);
  if (
    balances.available.gt(0) ||
    balances.restricted.gt(0) ||
    balances.locked.gt(0)
  )
    throw new AppError(
      'ACTIVE_BALANCE_EXISTS',
      'Withdraw or spend your balance before deleting the account'
    );
}

/** The balance rule, for the link flow to check before it spends the link. A review account has no rule. */
async function assertDeletable(userId: string): Promise<void> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { isReviewSandbox: true },
  });
  if (user && !user.isReviewSandbox) await assertNoBalance(userId);
}

async function sendDeletedEmail(
  email: string,
  firstName: string
): Promise<void> {
  const { subject, html, text } = renderGenericEmail({
    firstName,
    title: 'Your Wallecta account was deleted',
    body: 'Your account and personal details were removed. Records of past transactions are kept as the law requires, without your name or contact details. If you did not ask for this, contact support right away.',
  });
  try {
    await getEmailProvider().send({ to: email, subject, html, text });
  } catch {
    logger.warn('Could not send the account deletion email');
  }
}

export async function deleteAccount(userId: string): Promise<DeletionOutcome> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      firstName: true,
      isReviewSandbox: true,
      deletedAt: true,
    },
  });
  if (!user || user.deletedAt)
    throw new AppError('NOT_FOUND', 'Account not found');

  // The shared reviewer login must survive a store reviewer pressing "delete" (D-20): sign out
  // everywhere and put the demo data back, a few seconds later, in the worker.
  if (user.isReviewSandbox) {
    await revokeAllSessions(userId);
    await forgetDevices(userId);
    await enqueue(QUEUES.maintenance, JOBS.maintenance.resetReviewSandbox, {
      userId,
    });
    return 'SANDBOX_RESET';
  }

  await assertNoBalance(userId);
  await prisma.$transaction(async (tx) => {
    const { count } = await tx.user.updateMany({
      where: { id: userId, deletedAt: null },
      data: { ...tombstone(userId), deletedAt: new Date() },
    });
    if (count === 0) return; // a parallel request got there first
    await tx.savedBeneficiary.deleteMany({ where: { userId } });
    await writeAudit(tx, {
      actorId: userId,
      action: 'ACCOUNT_DELETED',
      entityType: 'User',
      entityId: userId,
      reason: 'Deleted by the account holder',
    });
  });
  await revokeAllSessions(userId);
  await forgetDevices(userId);
  await redis.del(userKey(userId));
  await sendDeletedEmail(user.email, user.firstName);

  // A top-up that landed between the check and the commit. Nothing is lost (the ledger has it),
  // but a human has to give it back.
  const after = await getBalances(userId);
  if (after.available.gt(0) || after.restricted.gt(0) || after.locked.gt(0))
    await alertOps(
      'Deleted account still holds money',
      [`user ${userId}`],
      `deleted-balance-${userId}`
    );
  return 'DELETED';
}

/** Always succeeds from the caller's side. A new link replaces the old one; a second ask within a minute is ignored. */
export async function requestDeletionLink(email: string): Promise<void> {
  const user = await prisma.user.findUnique({
    where: { email },
    select: {
      id: true,
      email: true,
      firstName: true,
      isReviewSandbox: true,
      deletedAt: true,
    },
  });
  if (!user || user.deletedAt) return;
  const allowed = await redis.set(cooldownKey(user.id), '1', 'EX', 60, 'NX');
  if (allowed === null) return;

  const token = randomBytes(32).toString('base64url');
  const hash = keyedHash('account-deletion', token);
  const previous = await redis.get(userKey(user.id));
  const pipeline = redis.multi();
  if (previous) pipeline.del(recordKey(previous), triesKey(previous));
  pipeline
    .set(
      recordKey(hash),
      JSON.stringify({ userId: user.id }),
      'EX',
      LINK_SECONDS
    )
    .set(userKey(user.id), hash, 'EX', LINK_SECONDS);
  await pipeline.exec();

  // The link is the secret: it goes only into this email, never into a job or a log.
  const { subject, html, text } = renderAccountDeletionEmail({
    firstName: user.firstName,
    url: `${env.WEB_MAIN_ORIGIN}${CONFIRM_PATH}?token=${token}`,
    expiresInMinutes: LINK_MINUTES,
  });
  try {
    await getEmailProvider({ sandbox: user.isReviewSandbox }).send({
      to: user.email,
      subject,
      html,
      text,
    });
  } catch {
    logger.warn('Could not send the account deletion link', {
      userId: user.id,
    });
  }
}

async function passwordMatches(
  hash: string,
  password: string
): Promise<boolean> {
  try {
    return await argon2.verify(hash, password);
  } catch {
    return false;
  }
}

export async function confirmDeletion(
  token: string,
  password: string
): Promise<DeletionOutcome> {
  const hash = keyedHash('account-deletion', token);
  const raw = await redis.get(recordKey(hash));
  if (!raw) throw badLink();
  const { userId } = JSON.parse(raw) as { userId: string };

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { passwordHash: true, deletedAt: true },
  });
  if (!user || user.deletedAt) {
    await redis.del(recordKey(hash));
    throw badLink();
  }
  if (!(await passwordMatches(user.passwordHash, password))) {
    // A link in the wrong hands must not become a password guessing tool.
    const tries = await redis.incr(triesKey(hash));
    await redis.expire(triesKey(hash), LINK_SECONDS, 'NX');
    if (tries >= MAX_PASSWORD_TRIES)
      await redis.del(recordKey(hash), userKey(userId));
    throw new AppError('UNAUTHORIZED', 'The password is incorrect');
  }
  // A balance still there is not the link's fault: tell the person before the link is spent.
  await assertDeletable(userId);
  // Single use: of two parallel confirmations only the one that removes the link goes on.
  if ((await redis.del(recordKey(hash))) !== 1) throw badLink();
  await redis.del(userKey(userId), triesKey(hash));
  return deleteAccount(userId);
}
