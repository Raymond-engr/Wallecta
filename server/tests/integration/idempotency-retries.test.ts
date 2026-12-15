import { randomUUID } from 'node:crypto';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { disconnectPrisma, prisma } from '../../src/config/prisma';
import { disconnectRedis } from '../../src/config/redis';
import { deleteUsers } from '../helpers/factories';
import { describeIntegration } from '../helpers/infra';
import { errorCode, pay, sendPay, signedInUser } from '../helpers/pay-app';

// Decision D-17: a 5xx is not stored, and a key left IN_PROGRESS by a dead process can be taken over.

const userIds: string[] = [];
const signedIn = () => signedInUser(userIds);
const send = sendPay;
const code = errorCode;

beforeEach(() => {
  pay.runs = 0;
});

afterAll(async () => {
  await deleteUsers(userIds);
  await disconnectPrisma();
  await disconnectRedis();
});

describeIntegration('idempotent() retries after an error or a crash', () => {
  it('does not store a 5xx: the key is released and a retry runs again', async () => {
    const { user, token } = await signedIn();
    const key = randomUUID();
    const payload = { amount: '100.00', fail: 'crash-once' };
    const first = await send(token, key, payload);
    expect(first.status).toBe(500);
    expect(first.headers['idempotent-replayed']).toBeUndefined();
    expect(
      await prisma.idempotencyKey.findUnique({
        where: { userId_key: { userId: user.id, key } },
      })
    ).toBeNull();

    const retry = await send(token, key, payload);
    expect(retry.status).toBe(201);
    expect(retry.headers['idempotent-replayed']).toBeUndefined();
    expect(pay.runs).toBe(2);

    const replay = await send(token, key, payload);
    expect(replay.headers['idempotent-replayed']).toBe('true');
    expect(replay.body).toEqual(retry.body);
    expect(pay.runs).toBe(2);
  });

  it('releases the key again when every attempt fails with a 5xx', async () => {
    const { token } = await signedIn();
    const key = randomUUID();
    const payload = { fail: 'crash' };
    expect((await send(token, key, payload)).status).toBe(500);
    const again = await send(token, key, payload);
    expect(again.status).toBe(500);
    expect(again.headers['idempotent-replayed']).toBeUndefined();
    expect(pay.runs).toBe(2);
  });

  describe('a key left IN_PROGRESS by a process that died', () => {
    const backdate = (userId: string, key: string, seconds: number) =>
      prisma.idempotencyKey.update({
        where: { userId_key: { userId, key } },
        data: { updatedAt: new Date(Date.now() - seconds * 1000) },
      });
    const wait = (ms: number) =>
      new Promise((resolve) => setTimeout(resolve, ms));

    it('is not taken over before 60 seconds', async () => {
      const { user, token } = await signedIn();
      const key = randomUUID();
      const payload = { amount: '100.00', slowFirstMs: 700 };
      const original = send(token, key, payload).then((r) => r);
      await wait(200);
      await backdate(user.id, key, 59);
      const early = await send(token, key, payload);
      expect(early.status).toBe(409);
      expect(code(early)).toBe('DUPLICATE_IDEMPOTENCY');
      expect((await original).status).toBe(201);
      expect(pay.runs).toBe(1);
    });

    it('is taken over by a retry, and the original cannot overwrite the new answer', async () => {
      const { user, token } = await signedIn();
      const key = randomUUID();
      const payload = { amount: '100.00', slowFirstMs: 900 };
      const original = send(token, key, payload).then((r) => r);
      await wait(200);
      await backdate(user.id, key, 61);

      const takeover = await send(token, key, payload);
      expect(takeover.status).toBe(201);
      expect(takeover.headers['idempotent-replayed']).toBeUndefined();
      expect(takeover.body.data.run).toBe(2);

      // The original finishes last. Its answer reaches its own client but is not stored.
      expect((await original).body.data.run).toBe(1);
      const replay = await send(token, key, payload);
      expect(replay.headers['idempotent-replayed']).toBe('true');
      expect(replay.body.data.run).toBe(2);
      expect(pay.runs).toBe(2);
    });

    it('lets exactly one of two concurrent takeovers run', async () => {
      const { user, token } = await signedIn();
      const key = randomUUID();
      const payload = { amount: '100.00', delayMs: 700 };
      const original = send(token, key, payload).then((r) => r);
      await wait(200);
      await backdate(user.id, key, 61);

      const retries = await Promise.all([
        send(token, key, payload),
        send(token, key, payload),
      ]);
      expect(retries.map((r) => r.status).sort()).toEqual([201, 409]);
      expect(code(retries.find((r) => r.status === 409)!)).toBe(
        'DUPLICATE_IDEMPOTENCY'
      );
      await original;
      expect(pay.runs).toBe(2);
    });

    it('still answers IDEMPOTENCY_KEY_REUSED for a different request', async () => {
      const { user, token } = await signedIn();
      const key = randomUUID();
      const original = send(token, key, {
        amount: '100.00',
        slowFirstMs: 500,
      }).then((r) => r);
      await wait(200);
      await backdate(user.id, key, 61);
      const other = await send(token, key, { amount: '999.00' });
      expect(other.status).toBe(409);
      expect(code(other)).toBe('IDEMPOTENCY_KEY_REUSED');
      await original;
      expect(pay.runs).toBe(1);
    });
  });
});
