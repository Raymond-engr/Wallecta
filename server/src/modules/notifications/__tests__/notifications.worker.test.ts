import type { Worker } from 'bullmq';
import { afterAll, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { disconnectPrisma, prisma } from '../../../config/prisma';
import { disconnectRedis } from '../../../config/redis';
import type { User } from '../../../generated/prisma/client';
import { fakeEmail, fakePush } from '../../../providers';
import {
  QUEUES,
  closeQueues,
  enqueueNotification,
  getQueue,
} from '../../../queues';
import { createUser, deleteUsers } from '../../../../tests/helpers/factories';
import { describeIntegration } from '../../../../tests/helpers/infra';

const mocks = vi.hoisted(() => ({
  getUserContact: vi.fn(),
  emitToUser: vi.fn(),
}));
vi.mock('../../users', () => ({ getUserContact: mocks.getUserContact }));
vi.mock('../../../sockets', () => ({ emitToUser: mocks.emitToUser }));

import { notificationsModule } from '..';

let ada: User;
let workers: Worker[] = [];

const until = async (check: () => Promise<boolean> | boolean, ms = 10_000) => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await check()) return;
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  throw new Error('Timed out waiting for condition');
};

beforeAll(async () => {
  ada = await createUser();
  // Other integration tests (the PIN lock ones) leave notification jobs waiting in this Redis, and a
  // worker would deliver them to the mocked contact. Start from an empty queue.
  await getQueue(QUEUES.notifications).obliterate({ force: true });
  // Started exactly as src/worker.ts does it, through the module.
  workers = notificationsModule.startWorkers?.() ?? [];
});

afterAll(async () => {
  await Promise.all(workers.map((worker) => worker.close()));
  await closeQueues();
  await deleteUsers([ada.id]);
  await disconnectPrisma();
  await disconnectRedis();
});

beforeEach(async () => {
  await prisma.pushToken.deleteMany({});
  await prisma.notification.deleteMany({});
  fakeEmail.outbox.length = 0;
  fakeEmail.control.reset();
  fakePush.sent.length = 0;
  fakePush.control.reset();
  mocks.emitToUser.mockReset();
  mocks.getUserContact.mockReset();
  mocks.getUserContact.mockResolvedValue({
    userId: ada.id,
    email: ada.email,
    phone: ada.phone,
    firstName: 'Ada',
    lastName: 'Obi',
  });
});

describeIntegration('the notifications worker', () => {
  it('serves the queue and job name that enqueueNotification uses', () => {
    expect(workers).toHaveLength(1);
  });

  it('delivers a notification enqueued the way other modules enqueue it', async () => {
    await prisma.pushToken.create({
      data: { userId: ada.id, token: 'ExponentPushToken[w1]', platform: 'IOS' },
    });
    await enqueueNotification({
      userId: ada.id,
      type: 'PIN_LOCKED',
      title: 'PIN locked',
      body: 'Your transaction PIN is locked for 30 minutes.',
      channels: ['in_app', 'push', 'email'],
    });
    await until(
      () => fakeEmail.outbox.length === 1 && fakePush.sent.length === 1
    );
    expect(await prisma.notification.count()).toBe(1);
    expect(mocks.emitToUser).toHaveBeenCalledWith(
      ada.id,
      'notification:new',
      expect.objectContaining({ type: 'PIN_LOCKED' })
    );
    expect(fakeEmail.outbox[0]?.subject).toContain('PIN is locked');
  });

  it("retries a failed channel on BullMQ's schedule without repeating the others", async () => {
    await prisma.pushToken.create({
      data: { userId: ada.id, token: 'ExponentPushToken[w2]', platform: 'IOS' },
    });
    fakeEmail.control.queueNext('unavailable');
    await enqueueNotification({
      userId: ada.id,
      type: 'WITHDRAWAL_COMPLETED',
      title: 'Withdrawal complete',
      body: 'Your money is on its way',
      data: { reference: 'WLT-20261216-ABC234' },
    });
    await until(() => fakeEmail.outbox.length === 1, 20_000);
    expect(fakePush.sent).toHaveLength(1);
    expect(await prisma.notification.count()).toBe(1);
    expect(mocks.emitToUser).toHaveBeenCalledTimes(1);
  }, 30_000);
});
