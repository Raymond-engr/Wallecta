import { randomUUID } from 'node:crypto';
import { UnrecoverableError, type Job } from 'bullmq';
import {
  afterAll,
  beforeAll,
  beforeEach,
  expect,
  it,
  vi,
  type Mock,
} from 'vitest';
import { AppError } from '../../../common/errors';
import { disconnectPrisma, prisma } from '../../../config/prisma';
import { disconnectRedis } from '../../../config/redis';
import type { User } from '../../../generated/prisma/client';
import { fakeEmail, fakePush } from '../../../providers';
import { createUser, deleteUsers } from '../../../../tests/helpers/factories';
import { describeIntegration } from '../../../../tests/helpers/infra';

const mocks = vi.hoisted(() => ({
  getUserContact: vi.fn(),
  emitToUser: vi.fn(),
}));
vi.mock('../../users', () => ({ getUserContact: mocks.getUserContact }));
vi.mock('../../../sockets', () => ({ emitToUser: mocks.emitToUser }));

import { processNotification } from '../notifications.jobs';

let ada: User;

/** A job that looks like BullMQ's: a fresh id per call unless one is given, so each test gets its own delivery. */
const unique = (label: string) => `${label}-${randomUUID()}`;
const job = (data: unknown, id: string = randomUUID()): Job =>
  ({ id, timestamp: 1_765_000_000_000, data }) as unknown as Job;

const payload = (extra: Record<string, unknown> = {}) => ({
  userId: ada.id,
  type: 'WITHDRAWAL_COMPLETED',
  title: 'Withdrawal complete',
  body: 'Your money is on its way',
  data: { reference: 'WLT-20261216-ABC234', amount: '5000.00' },
  ...extra,
});

const addDevice = (token: string, userId = ada.id, platform = 'IOS' as const) =>
  prisma.pushToken.create({ data: { userId, token, platform } });

beforeAll(async () => {
  ada = await createUser();
});

afterAll(async () => {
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

describeIntegration('processNotification: one delivery', () => {
  it('stores the row, announces it live, pushes to the device and emails the user', async () => {
    await addDevice('ExponentPushToken[phone1]');
    await processNotification(job(payload()));

    const rows = await prisma.notification.findMany();
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      userId: ada.id,
      type: 'WITHDRAWAL_COMPLETED',
      title: 'Withdrawal complete',
      readAt: null,
    });
    expect(mocks.emitToUser).toHaveBeenCalledTimes(1);
    const [userId, event, live] = mocks.emitToUser.mock.calls[0] as [
      string,
      string,
      { id: string },
    ];
    expect([userId, event, live.id]).toEqual([
      ada.id,
      'notification:new',
      rows[0]?.id,
    ]);

    expect(fakePush.sent).toHaveLength(1);
    expect(fakePush.sent[0]).toMatchObject({
      to: 'ExponentPushToken[phone1]',
      title: 'Withdrawal complete',
      data: {
        reference: 'WLT-20261216-ABC234',
        type: 'WITHDRAWAL_COMPLETED',
        notificationId: rows[0]?.id,
      },
    });

    expect(fakeEmail.outbox).toHaveLength(1);
    expect(fakeEmail.outbox[0]).toMatchObject({ to: ada.email });
    expect(fakeEmail.outbox[0]?.subject).toContain('withdrawal is complete');
    expect(fakeEmail.outbox[0]?.text).toContain('Hi Ada,');
  });

  it('does not email an unknown type unless the sender asks', async () => {
    await processNotification(
      job(payload({ type: 'SOMETHING_NEW', data: undefined }))
    );
    expect(await prisma.notification.count()).toBe(1);
    expect(fakeEmail.outbox).toHaveLength(0);
    await processNotification(
      job(payload({ type: 'SOMETHING_NEW', channels: ['email'] }))
    );
    expect(fakeEmail.outbox).toHaveLength(1);
  });

  it('sends only the channels the sender asked for', async () => {
    await addDevice('ExponentPushToken[phone1]');
    await processNotification(job(payload({ channels: ['email'] })));
    expect(await prisma.notification.count()).toBe(0);
    expect(mocks.emitToUser).not.toHaveBeenCalled();
    expect(fakePush.sent).toHaveLength(0);
    expect(fakeEmail.outbox).toHaveLength(1);
  });

  it('treats a channel with nobody to reach as done, not as an error', async () => {
    mocks.getUserContact.mockResolvedValue({
      userId: ada.id,
      email: '',
      phone: ada.phone,
      firstName: 'Ada',
      lastName: 'Obi',
    });
    await expect(processNotification(job(payload()))).resolves.toBeUndefined();
    expect(await prisma.notification.count()).toBe(1);
    expect(fakePush.sent).toHaveLength(0);
    expect(fakeEmail.outbox).toHaveLength(0);
  });

  it('never pushes to a web token', async () => {
    await addDevice('web-subscription-endpoint', ada.id, 'WEB' as never);
    await processNotification(job(payload()));
    expect(fakePush.sent).toHaveLength(0);
  });

  it('turns off a device that Expo says is gone, and still succeeds', async () => {
    await addDevice('ExponentPushToken[DeadToken1]');
    await addDevice('ExponentPushToken[alive1]');
    await processNotification(job(payload()));
    // Compared by token, not by row order: string ordering depends on the database collation.
    const tokens = await prisma.pushToken.findMany();
    expect(
      Object.fromEntries(tokens.map((t) => [t.token, t.isActive]))
    ).toEqual({
      'ExponentPushToken[DeadToken1]': false,
      'ExponentPushToken[alive1]': true,
    });
  });

  it('skips email and push, keeps the in-app row, when the user is gone', async () => {
    mocks.getUserContact.mockRejectedValue(new AppError('NOT_FOUND'));
    await expect(processNotification(job(payload()))).resolves.toBeUndefined();
    expect(await prisma.notification.count()).toBe(1);
    expect(fakeEmail.outbox).toHaveLength(0);
  });

  it('writes no row for a user that does not exist, and does not retry', async () => {
    await expect(
      processNotification(
        job(payload({ userId: randomUUID(), channels: ['in_app'] }))
      )
    ).resolves.toBeUndefined();
    expect(await prisma.notification.count()).toBe(0);
  });
});

describeIntegration('processNotification: retries', () => {
  it('retries only the channel that failed and never repeats the others', async () => {
    await addDevice('ExponentPushToken[phone1]');
    const sameJob = job(payload(), unique('retry-job'));
    fakeEmail.control.queueNext('unavailable');

    await expect(processNotification(sameJob)).rejects.toThrow(
      'Notification channels failed: email'
    );
    expect(fakePush.sent).toHaveLength(1);
    expect(fakeEmail.outbox).toHaveLength(0);

    await expect(processNotification(sameJob)).resolves.toBeUndefined();
    expect(fakePush.sent).toHaveLength(1); // not again
    expect(fakeEmail.outbox).toHaveLength(1);
    expect(await prisma.notification.count()).toBe(1); // not a second row
    expect(mocks.emitToUser).toHaveBeenCalledTimes(1);
  });

  it('does nothing more when a finished job runs a second time', async () => {
    await addDevice('ExponentPushToken[phone1]');
    const sameJob = job(payload(), unique('twice-job'));
    await processNotification(sameJob);
    await processNotification(sameJob);
    expect(await prisma.notification.count()).toBe(1);
    expect(fakePush.sent).toHaveLength(1);
    expect(fakeEmail.outbox).toHaveLength(1);
  });

  it('retries the push when every device was refused for a reason that may pass', async () => {
    await addDevice('ExponentPushToken[phone1]');
    const sameJob = job(payload({ channels: ['push'] }), unique('push-job'));
    fakePush.control.queueNext('unavailable');
    await expect(processNotification(sameJob)).rejects.toThrow(
      'Notification channels failed: push'
    );
    await processNotification(sameJob);
    expect(fakePush.sent).toHaveLength(1);
  });

  it('retries everything about a user when the contact lookup fails for a passing reason', async () => {
    const sameJob = job(payload(), unique('contact-job'));
    mocks.getUserContact.mockRejectedValueOnce(
      new AppError('INTERNAL_ERROR', 'Not implemented: users.getUserContact')
    );
    await expect(processNotification(sameJob)).rejects.toThrow(
      'Notification channels failed: push, email'
    );
    expect(await prisma.notification.count()).toBe(1); // in-app does not wait for the lookup
    await processNotification(sameJob);
    expect(fakeEmail.outbox).toHaveLength(1);
    expect(await prisma.notification.count()).toBe(1);
  });

  it('gives a recycled job id a new row once the job timestamp differs', async () => {
    const id = unique('recycled');
    const first = { id, timestamp: 1, data: payload() } as unknown as Job;
    const later = { id, timestamp: 2, data: payload() } as unknown as Job;
    await processNotification(first);
    await processNotification(later);
    expect(await prisma.notification.count()).toBe(2);
  });

  it('refuses a payload that is not a notification, without using up retries', async () => {
    for (const bad of [{}, payload({ userId: 'nope' }), payload({ title: '' })])
      await expect(processNotification(job(bad))).rejects.toBeInstanceOf(
        UnrecoverableError
      );
    expect(await prisma.notification.count()).toBe(0);
  });
});

describeIntegration('processNotification: what is sent', () => {
  it('puts only what the sender gave, the type and the row id in a push', async () => {
    await addDevice('ExponentPushToken[phone1]');
    await processNotification(
      job(payload({ data: { reference: 'WLT-1' }, channels: ['push'] }))
    );
    // No row was asked for, so there is no notificationId to point at.
    expect(fakePush.sent[0]?.data).toEqual({
      reference: 'WLT-1',
      type: 'WITHDRAWAL_COMPLETED',
    });
  });

  it('escapes the name and text it puts in an email', async () => {
    mocks.getUserContact.mockResolvedValue({
      userId: ada.id,
      email: ada.email,
      phone: ada.phone,
      firstName: '<script>x</script>',
      lastName: 'Obi',
    });
    await processNotification(
      job(payload({ type: 'GENERIC', channels: ['email'], body: '<b>hi</b>' }))
    );
    const html = fakeEmail.outbox[0]?.html ?? '';
    expect(html).not.toContain('<script>x');
    expect(html).not.toContain('<b>hi</b>');
  });

  it('asks the users module once per job, not once per channel', async () => {
    await addDevice('ExponentPushToken[phone1]');
    await processNotification(job(payload()));
    expect(mocks.getUserContact).toHaveBeenCalledTimes(1);
    expect((mocks.getUserContact as Mock).mock.calls[0]).toEqual([ada.id]);
  });
});
