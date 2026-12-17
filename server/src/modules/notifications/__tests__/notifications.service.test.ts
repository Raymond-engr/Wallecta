import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest';
import { disconnectPrisma, prisma } from '../../../config/prisma';
import { disconnectRedis } from '../../../config/redis';
import type { User } from '../../../generated/prisma/client';
import { createUser, deleteUsers } from '../../../../tests/helpers/factories';
import { describeIntegration } from '../../../../tests/helpers/infra';
import {
  deactivatePushToken,
  listNotifications,
  markNotificationRead,
  registerPushToken,
} from '../notifications.service';

let ada: User;
let bayo: User;

const token = (n: string) => `ExponentPushToken[${n}]`;
const activeTokens = async (userId: string) =>
  (
    await prisma.pushToken.findMany({
      where: { userId, isActive: true },
      select: { token: true },
    })
  )
    .map((row) => row.token)
    .sort();

beforeAll(async () => {
  [ada, bayo] = await Promise.all([createUser(), createUser()]);
});

afterAll(async () => {
  await deleteUsers([ada.id, bayo.id]);
  await disconnectPrisma();
  await disconnectRedis();
});

beforeEach(async () => {
  await prisma.pushToken.deleteMany({});
  await prisma.notification.deleteMany({});
});

describeIntegration('push tokens', () => {
  it('saves a token and refreshes it when the app registers it again', async () => {
    await registerPushToken(ada.id, token('one'), 'IOS');
    const first = await prisma.pushToken.findUniqueOrThrow({
      where: { token: token('one') },
    });
    await registerPushToken(ada.id, token('one'), 'ANDROID');
    const second = await prisma.pushToken.findUniqueOrThrow({
      where: { token: token('one') },
    });
    expect(await prisma.pushToken.count()).toBe(1);
    expect(second.id).toBe(first.id);
    expect(second.platform).toBe('ANDROID');
    expect(second.lastSeenAt.getTime()).toBeGreaterThanOrEqual(
      first.lastSeenAt.getTime()
    );
  });

  it('moves a token to the user who signed in on the device last', async () => {
    await registerPushToken(ada.id, token('shared'), 'IOS');
    await registerPushToken(bayo.id, token('shared'), 'IOS');
    expect(await activeTokens(ada.id)).toEqual([]);
    expect(await activeTokens(bayo.id)).toEqual([token('shared')]);
  });

  it('turns a deactivated token back on when the device registers it again', async () => {
    await registerPushToken(ada.id, token('back'), 'IOS');
    await deactivatePushToken(token('back'));
    expect(await activeTokens(ada.id)).toEqual([]);
    await registerPushToken(ada.id, token('back'), 'IOS');
    expect(await activeTokens(ada.id)).toEqual([token('back')]);
  });

  it('keeps only the 10 newest active tokens of a user', async () => {
    for (let i = 1; i <= 12; i += 1) {
      await registerPushToken(ada.id, token(`t${i}`), 'ANDROID');
      // lastSeenAt has millisecond precision: keep two registrations from tying.
      await new Promise((resolve) => setTimeout(resolve, 5));
    }
    const active = await activeTokens(ada.id);
    expect(active).toHaveLength(10);
    expect(active).not.toContain(token('t1'));
    expect(active).not.toContain(token('t2'));
    expect(active).toContain(token('t12'));
  });

  it('survives two registrations of one new token at the same moment', async () => {
    await Promise.all([
      registerPushToken(ada.id, token('race'), 'IOS'),
      registerPushToken(ada.id, token('race'), 'IOS'),
    ]);
    expect(await prisma.pushToken.count()).toBe(1);
  });

  it('refuses an empty or oversized token', async () => {
    await expect(registerPushToken(ada.id, '   ', 'IOS')).rejects.toMatchObject(
      { code: 'VALIDATION_ERROR' }
    );
    await expect(
      registerPushToken(ada.id, 'x'.repeat(513), 'IOS')
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });

  it('does not mind deactivating a token it has never seen', async () => {
    await expect(
      deactivatePushToken(token('unknown'))
    ).resolves.toBeUndefined();
  });
});

async function seed(userId: string, count: number, readCount = 0) {
  for (let i = 0; i < count; i += 1) {
    await prisma.notification.create({
      data: {
        userId,
        type: 'TEST',
        title: `n${i}`,
        body: 'b',
        createdAt: new Date(Date.now() - (count - i) * 1000),
        ...(i < readCount && { readAt: new Date() }),
      },
    });
  }
}

describeIntegration('listing and reading', () => {
  it("lists newest first with a total, and only the caller's own", async () => {
    await seed(ada.id, 5);
    await seed(bayo.id, 3);
    const page = await listNotifications(ada.id, { page: 1, limit: 2 });
    expect(page.total).toBe(5);
    expect(page.items.map((n) => n.title)).toEqual(['n4', 'n3']);
    const next = await listNotifications(ada.id, { page: 3, limit: 2 });
    expect(next.items.map((n) => n.title)).toEqual(['n0']);
  });

  it('can list only the unread ones', async () => {
    await seed(ada.id, 4, 3);
    const unread = await listNotifications(ada.id, {
      page: 1,
      limit: 20,
      unread: true,
    });
    expect(unread.total).toBe(1);
    expect(unread.items[0]?.readAt).toBeNull();
  });

  it('marks a notification read once, and again without changing the time', async () => {
    await seed(ada.id, 1);
    const row = await prisma.notification.findFirstOrThrow();
    const first = await markNotificationRead(ada.id, row.id);
    expect(first.readAt).not.toBeNull();
    const second = await markNotificationRead(ada.id, row.id);
    expect(second.readAt).toBe(first.readAt);
  });

  it('answers NOT_FOUND for a notification that belongs to someone else or does not exist', async () => {
    await seed(bayo.id, 1);
    const theirs = await prisma.notification.findFirstOrThrow();
    await expect(markNotificationRead(ada.id, theirs.id)).rejects.toMatchObject(
      { code: 'NOT_FOUND' }
    );
    expect(
      (
        await prisma.notification.findUniqueOrThrow({
          where: { id: theirs.id },
        })
      ).readAt
    ).toBeNull();
    await expect(
      markNotificationRead(ada.id, '0199d8f0-0000-7000-8000-000000000000')
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });
});
