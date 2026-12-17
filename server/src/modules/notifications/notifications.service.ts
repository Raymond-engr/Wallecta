import { AppError } from '../../common/errors';
import { pageArgs, type PaginationQuery } from '../../common/utils/pagination';
import { prisma } from '../../config/prisma';
import type { Notification } from '../../generated/prisma/client';

// CONTRACTS section 9. To SEND a notification, other modules call enqueueNotification from queues.

export type PushPlatform = 'IOS' | 'ANDROID' | 'WEB';

/** A phone has a handful of installs at most; older ones are almost certainly dead tokens. */
const MAX_ACTIVE_TOKENS_PER_USER = 10;
const MAX_TOKEN_LENGTH = 512;

const isUniqueViolation = (error: unknown): boolean =>
  typeof error === 'object' &&
  error !== null &&
  (error as { code?: unknown }).code === 'P2002';

/**
 * Saves a device token for the user. The same token seen again is refreshed, and a token that now
 * belongs to a different signed-in user moves to that user, so the previous account stops
 * receiving the device's notifications.
 */
export async function registerPushToken(
  userId: string,
  token: string,
  platform: PushPlatform
): Promise<void> {
  const clean = token.trim();
  if (!clean || clean.length > MAX_TOKEN_LENGTH)
    throw new AppError('VALIDATION_ERROR', 'The push token is not valid', [
      { field: 'token', message: 'Send the device push token' },
    ]);
  const save = () =>
    prisma.$transaction(async (tx) => {
      await tx.pushToken.upsert({
        where: { token: clean },
        create: { userId, token: clean, platform },
        update: { userId, platform, isActive: true, lastSeenAt: new Date() },
      });
      const overflow = await tx.pushToken.findMany({
        where: { userId, isActive: true },
        orderBy: [{ lastSeenAt: 'desc' }, { id: 'desc' }],
        skip: MAX_ACTIVE_TOKENS_PER_USER,
        select: { id: true },
      });
      if (overflow.length > 0)
        await tx.pushToken.updateMany({
          where: { id: { in: overflow.map((row) => row.id) } },
          data: { isActive: false },
        });
    });
  try {
    await save();
  } catch (error) {
    // Two registrations of a new token raced on the unique index: the second one now updates.
    if (!isUniqueViolation(error)) throw error;
    await save();
  }
}

/** Stops sending to a token. An unknown token is not an error. */
export async function deactivatePushToken(token: string): Promise<void> {
  await prisma.pushToken.updateMany({
    where: { token: token.trim(), isActive: true },
    data: { isActive: false },
  });
}

export type PublicNotification = {
  id: string;
  type: string;
  title: string;
  body: string;
  data: unknown;
  readAt: string | null;
  createdAt: string;
};

export function toPublicNotification(row: Notification): PublicNotification {
  return {
    id: row.id,
    type: row.type,
    title: row.title,
    body: row.body,
    data: row.data ?? null,
    readAt: row.readAt ? row.readAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
  };
}

/** Newest first. Only the caller's own rows are ever read. */
export async function listNotifications(
  userId: string,
  query: PaginationQuery & { unread?: boolean }
): Promise<{ items: PublicNotification[]; total: number }> {
  const where = { userId, ...(query.unread && { readAt: null }) };
  const [rows, total] = await Promise.all([
    prisma.notification.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      ...pageArgs(query),
    }),
    prisma.notification.count({ where }),
  ]);
  return { items: rows.map(toPublicNotification), total };
}

/** Marks one notification read. A missing or foreign id is NOT_FOUND; reading it twice is fine. */
export async function markNotificationRead(
  userId: string,
  id: string
): Promise<PublicNotification> {
  await prisma.notification.updateMany({
    where: { id, userId, readAt: null },
    data: { readAt: new Date() },
  });
  const row = await prisma.notification.findFirst({ where: { id, userId } });
  if (!row) throw new AppError('NOT_FOUND', 'Notification not found');
  return toPublicNotification(row);
}
