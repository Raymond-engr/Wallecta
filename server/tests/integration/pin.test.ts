import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { afterAll, expect, it } from 'vitest';
import {
  idempotent,
  requireAuth,
  requirePin,
} from '../../src/common/middleware';
import { sendSuccess } from '../../src/common/utils/response';
import { disconnectPrisma, prisma } from '../../src/config/prisma';
import { disconnectRedis } from '../../src/config/redis';
import { closeQueues, getQueue } from '../../src/queues';
import { buildTestApp } from '../helpers/app';
import { createUser, deleteUsers, signIn } from '../helpers/factories';
import { describeIntegration } from '../helpers/infra';

const PIN = '1234';
const WRONG = '4321';
const userIds: string[] = [];
let runs = 0;

const app = buildTestApp((a) => {
  a.post('/pay', requireAuth, requirePin, (_req, res) => {
    runs += 1;
    sendSuccess(res, { message: 'Paid' });
  });
  a.post('/pay-once', requireAuth, requirePin, idempotent(), (_req, res) => {
    runs += 1;
    sendSuccess(res, { message: 'Paid', status: 201 });
  });
});

afterAll(async () => {
  await deleteUsers(userIds);
  await closeQueues();
  await disconnectPrisma();
  await disconnectRedis();
});

async function newUser(options: { pin?: string } = { pin: PIN }) {
  const user = await createUser(options);
  userIds.push(user.id);
  return { user, token: (await signIn(user)).token };
}

const pay = (token: string, pin?: string, path = '/pay') => {
  const req = request(app).post(path).set('Authorization', `Bearer ${token}`);
  return pin ? req.set('x-transaction-pin', pin) : req;
};
const body = (res: { body: unknown }) =>
  res.body as { error: { code: string; data?: Record<string, unknown> } };
const alerts = async (userId: string) =>
  (
    await getQueue('notifications').getJobs([
      'waiting',
      'delayed',
      'active',
      'completed',
      'failed',
    ])
  ).filter((job) => (job.data as { userId?: string }).userId === userId);

describeIntegration('requirePin', () => {
  it('accepts the right PIN', async () => {
    const { token } = await newUser();
    expect((await pay(token, PIN)).status).toBe(200);
  });

  it('needs a PIN header, and a PIN to have been set', async () => {
    const { token } = await newUser();
    const missing = await pay(token);
    expect(missing.status).toBe(403);
    expect(body(missing).error.code).toBe('PIN_REQUIRED');
    const { token: noPinToken } = await newUser({});
    expect(body(await pay(noPinToken, PIN)).error.code).toBe('PIN_REQUIRED');
  });

  it('does not count a malformed PIN as an attempt', async () => {
    const { user, token } = await newUser();
    for (const bad of ['12', 'abcd', '12345', '123456']) {
      expect(body(await pay(token, bad)).error.code).toBe('VALIDATION_ERROR');
    }
    expect(
      (await prisma.user.findUniqueOrThrow({ where: { id: user.id } }))
        .pinFailedAttempts
    ).toBe(0);
  });

  it('counts wrong PINs down, locks on the fifth, and queues one alert', async () => {
    const { user, token } = await newUser();
    for (const remaining of [4, 3, 2, 1]) {
      const res = await pay(token, WRONG);
      expect(res.status).toBe(403);
      expect(body(res)).toMatchObject({
        error: { code: 'INVALID_PIN', data: { remainingAttempts: remaining } },
      });
    }
    const fifth = await pay(token, WRONG);
    expect(body(fifth).error.code).toBe('PIN_LOCKED');

    const row = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    const minutes =
      ((row.pinLockedUntil?.getTime() ?? 0) - Date.now()) / 60_000;
    expect(minutes).toBeGreaterThan(29);
    expect(minutes).toBeLessThanOrEqual(30);

    // Even the right PIN is refused while locked, and no further alert is sent.
    expect(body(await pay(token, PIN)).error.code).toBe('PIN_LOCKED');
    expect(await alerts(user.id)).toHaveLength(1);
    expect((await alerts(user.id))[0]?.data).toMatchObject({
      type: 'PIN_LOCKED',
      userId: user.id,
    });
  });

  it('a right PIN resets the count', async () => {
    const { user, token } = await newUser();
    await pay(token, WRONG);
    await pay(token, WRONG);
    expect((await pay(token, PIN)).status).toBe(200);
    expect(
      (await prisma.user.findUniqueOrThrow({ where: { id: user.id } }))
        .pinFailedAttempts
    ).toBe(0);
    expect(body(await pay(token, WRONG)).error.data).toEqual({
      remainingAttempts: 4,
    });
  });

  it('parallel wrong guesses cannot get past five tries', async () => {
    const { user, token } = await newUser();
    const results = await Promise.all(
      Array.from({ length: 12 }, () => pay(token, WRONG))
    );
    const codes = results.map((r) => body(r).error.code);
    expect(codes.filter((c) => c === 'INVALID_PIN').length).toBeLessThanOrEqual(
      4
    );
    expect(
      codes.filter((c) => c === 'PIN_LOCKED').length
    ).toBeGreaterThanOrEqual(8);
    expect(body(await pay(token, PIN)).error.code).toBe('PIN_LOCKED');
    expect(await alerts(user.id)).toHaveLength(1);
  });

  it('lets the user back in once the lock has run out, with a fresh count', async () => {
    const { user, token } = await newUser();
    for (let i = 0; i < 5; i += 1) await pay(token, WRONG);
    await prisma.user.update({
      where: { id: user.id },
      data: { pinLockedUntil: new Date(Date.now() - 1000) },
    });
    expect((await pay(token, PIN)).status).toBe(200);
    const row = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    expect(row).toMatchObject({ pinFailedAttempts: 0, pinLockedUntil: null });
  });

  it('a wrong PIN does not use up the idempotency key', async () => {
    const { token } = await newUser();
    const key = randomUUID();
    runs = 0;
    const wrong = await pay(token, WRONG, '/pay-once').set(
      'Idempotency-Key',
      key
    );
    expect(body(wrong).error.code).toBe('INVALID_PIN');
    const right = await pay(token, PIN, '/pay-once').set(
      'Idempotency-Key',
      key
    );
    expect(right.status).toBe(201);
    expect(right.headers['idempotent-replayed']).toBeUndefined();
    expect(runs).toBe(1);
  });
});
