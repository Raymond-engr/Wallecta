import argon2 from 'argon2';
import type { NextFunction, Request, Response } from 'express';
import { logger } from '../../config/logger';
import { prisma } from '../../config/prisma';
import { enqueueNotification } from '../../queues';
import { AppError } from '../errors';

const MAX_ATTEMPTS = 5;
const LOCK_MS = 30 * 60 * 1000;
const PIN_FORMAT = /^\d{6}$/;

function locked(until?: Date): AppError {
  return new AppError(
    'PIN_LOCKED',
    'Too many wrong PINs. PIN entry is locked for 30 minutes',
    undefined,
    until ? { lockedUntil: until.toISOString() } : undefined
  );
}

/** Sets the lock once. Returns the lock time only to the call that set it, so the alert is sent once. */
async function lock(userId: string, now: Date): Promise<Date | null> {
  const until = new Date(now.getTime() + LOCK_MS);
  const { count } = await prisma.user.updateMany({
    where: {
      id: userId,
      OR: [{ pinLockedUntil: null }, { pinLockedUntil: { lte: now } }],
    },
    data: { pinLockedUntil: until },
  });
  return count === 1 ? until : null;
}

async function alertLocked(userId: string): Promise<void> {
  try {
    await enqueueNotification({
      userId,
      type: 'PIN_LOCKED',
      title: 'Transaction PIN locked',
      body: 'Your transaction PIN was locked for 30 minutes after 5 wrong attempts. If this was not you, contact support.',
      channels: ['email', 'push', 'in_app'],
    });
  } catch (error) {
    logger.error('Could not queue the PIN lock alert', {
      userId,
      message: error instanceof Error ? error.message : 'unknown',
    });
  }
}

/** Whoever sets the lock first sends the alert, however the lock was reached. */
async function lockAndAlert(userId: string, now: Date): Promise<Date | null> {
  const until = await lock(userId, now);
  if (until) await alertLocked(userId);
  return until;
}

async function verifyPin(hash: string, pin: string): Promise<boolean> {
  try {
    return await argon2.verify(hash, pin);
  } catch {
    return false;
  }
}

/**
 * Checks the 6-digit `x-transaction-pin` header. After `requireAuth` and `validate`
 * (a malformed request must not burn an attempt) and before `idempotent` (a wrong
 * PIN must not consume the key).
 *
 * Each try is counted in the database BEFORE the PIN is compared, with an atomic
 * increment. Parallel guesses therefore cannot get past 5: the sixth is refused
 * without being checked. The fifth wrong PIN locks entry for 30 minutes and queues
 * an alert. A correct PIN resets the count.
 */
export async function requirePin(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  if (!req.auth) throw new AppError('UNAUTHORIZED');
  const userId = req.auth.userId;
  const pin = req.header('x-transaction-pin');
  if (!pin) throw new AppError('PIN_REQUIRED');
  if (!PIN_FORMAT.test(pin)) {
    throw new AppError('VALIDATION_ERROR', 'The PIN is 6 digits', [
      { field: 'x-transaction-pin', message: 'Use 6 digits' },
    ]);
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { pinHash: true, pinLockedUntil: true },
  });
  if (!user) throw new AppError('UNAUTHORIZED');
  if (!user.pinHash)
    throw new AppError('PIN_REQUIRED', 'Set your transaction PIN first');

  const now = new Date();
  if (user.pinLockedUntil && user.pinLockedUntil > now)
    throw locked(user.pinLockedUntil);
  if (user.pinLockedUntil) {
    // The lock has run out: start a fresh count.
    await prisma.user.updateMany({
      where: { id: userId, pinLockedUntil: { lte: now } },
      data: { pinLockedUntil: null, pinFailedAttempts: 0 },
    });
  }

  const { pinFailedAttempts: attempt } = await prisma.user.update({
    where: { id: userId },
    data: { pinFailedAttempts: { increment: 1 } },
    select: { pinFailedAttempts: true },
  });
  if (attempt > MAX_ATTEMPTS) {
    await lockAndAlert(userId, now);
    throw locked();
  }

  if (await verifyPin(user.pinHash, pin)) {
    await prisma.user.updateMany({
      where: { id: userId, pinFailedAttempts: { gt: 0 }, pinLockedUntil: null },
      data: { pinFailedAttempts: 0 },
    });
    next();
    return;
  }

  if (attempt >= MAX_ATTEMPTS) {
    const until = await lockAndAlert(userId, now);
    throw locked(until ?? undefined);
  }
  throw new AppError('INVALID_PIN', undefined, undefined, {
    remainingAttempts: MAX_ATTEMPTS - attempt,
  });
}
