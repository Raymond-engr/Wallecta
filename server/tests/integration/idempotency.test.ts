import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { afterAll, beforeEach, expect, it } from 'vitest';
import { AppError } from '../../src/common/errors';
import { idempotent, requireAuth } from '../../src/common/middleware';
import { sendSuccess } from '../../src/common/utils/response';
import { disconnectPrisma, prisma } from '../../src/config/prisma';
import { disconnectRedis } from '../../src/config/redis';
import { buildTestApp } from '../helpers/app';
import { createUser, deleteUsers, signIn } from '../helpers/factories';
import { describeIntegration } from '../helpers/infra';

let runs = 0;
const userIds: string[] = [];

const app = buildTestApp((a) => {
  a.post('/pay', requireAuth, idempotent(), async (req, res) => {
    runs += 1;
    const input = req.body as {
      amount?: string;
      delayMs?: number;
      fail?: string;
    };
    if (input.delayMs)
      await new Promise((resolve) => setTimeout(resolve, input.delayMs));
    if (input.fail === 'funds') throw new AppError('INSUFFICIENT_FUNDS');
    if (input.fail === 'crash') throw new Error('database exploded');
    sendSuccess(res, {
      message: 'Paid',
      status: 201,
      data: {
        run: runs,
        secret: 'CARD-CODE-1234',
        amount: input.amount ?? '0.00',
      },
    });
  });
});

beforeEach(() => {
  runs = 0;
});

afterAll(async () => {
  await deleteUsers(userIds);
  await disconnectPrisma();
  await disconnectRedis();
});

async function signedInUser() {
  const user = await createUser();
  userIds.push(user.id);
  return { user, token: (await signIn(user)).token };
}

const send = (
  token: string,
  key: string | undefined,
  payload: object = { amount: '100.00' },
  query = ''
) => {
  const req = request(app)
    .post(`/pay${query}`)
    .set('Authorization', `Bearer ${token}`);
  return (key ? req.set('Idempotency-Key', key) : req).send(payload);
};
const code = (res: { body: unknown }) =>
  (res.body as { error: { code: string } }).error.code;

describeIntegration('idempotent()', () => {
  it('needs a UUID Idempotency-Key', async () => {
    const { token } = await signedInUser();
    expect(code(await send(token, undefined))).toBe('IDEMPOTENCY_KEY_REQUIRED');
    const bad = await send(token, 'not-a-uuid');
    expect(bad.status).toBe(400);
    expect(code(bad)).toBe('IDEMPOTENCY_KEY_REQUIRED');
    expect(runs).toBe(0);
  });

  it('runs once and replays the stored response, flagged as a replay', async () => {
    const { token } = await signedInUser();
    const key = randomUUID();
    const first = await send(token, key);
    expect(first.status).toBe(201);
    expect(first.headers['idempotent-replayed']).toBeUndefined();

    const again = await send(token, key);
    expect(again.status).toBe(201);
    expect(again.headers['idempotent-replayed']).toBe('true');
    expect(again.body).toEqual(first.body);
    expect(runs).toBe(1);
  });

  it('answers IDEMPOTENCY_KEY_REUSED when the same key comes with a different request', async () => {
    const { token } = await signedInUser();
    const key = randomUUID();
    await send(token, key, { amount: '100.00' });
    const changedBody = await send(token, key, { amount: '999.00' });
    expect(changedBody.status).toBe(409);
    expect(code(changedBody)).toBe('IDEMPOTENCY_KEY_REUSED');
    expect(code(await send(token, key, { amount: '100.00' }, '?x=1'))).toBe(
      'IDEMPOTENCY_KEY_REUSED'
    );
    expect(runs).toBe(1);
  });

  it('treats a body with the same content in another key order as the same request', async () => {
    const { token } = await signedInUser();
    const key = randomUUID();
    await send(token, key, { amount: '5.00', note: 'a' });
    const reordered = await send(token, key, { note: 'a', amount: '5.00' });
    expect(reordered.headers['idempotent-replayed']).toBe('true');
    expect(runs).toBe(1);
  });

  it('answers DUPLICATE_IDEMPOTENCY while the first request is still running, then replays', async () => {
    const { token } = await signedInUser();
    const key = randomUUID();
    const slow = send(token, key, { amount: '100.00', delayMs: 600 }).then(
      (r) => r
    );
    await new Promise((resolve) => setTimeout(resolve, 200));
    const during = await send(token, key, { amount: '100.00', delayMs: 600 });
    expect(during.status).toBe(409);
    expect(code(during)).toBe('DUPLICATE_IDEMPOTENCY');

    const first = await slow;
    expect(first.status).toBe(201);
    const after = await send(token, key, { amount: '100.00', delayMs: 600 });
    expect(after.headers['idempotent-replayed']).toBe('true');
    expect(runs).toBe(1);
  });

  it('lets exactly one of two concurrent first requests run', async () => {
    const { token } = await signedInUser();
    const key = randomUUID();
    const slow = { amount: '100.00', delayMs: 400 };
    const results = await Promise.all([
      send(token, key, slow),
      send(token, key, slow),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(code(results.find((r) => r.status === 409)!)).toBe(
      'DUPLICATE_IDEMPOTENCY'
    );
    expect(runs).toBe(1);
  });

  it('runs a burst of twenty identical requests once', async () => {
    const { token } = await signedInUser();
    const key = randomUUID();
    const results = await Promise.all(
      Array.from({ length: 20 }, () => send(token, key))
    );
    expect(
      results.filter(
        (r) => r.status === 201 && !r.headers['idempotent-replayed']
      )
    ).toHaveLength(1);
    expect(results.every((r) => [201, 409].includes(r.status))).toBe(true);
    expect(runs).toBe(1);
  });

  it('replays error responses too, so an unknown outcome is never run twice', async () => {
    const { token } = await signedInUser();
    const key = randomUUID();
    const first = await send(token, key, { fail: 'funds' });
    expect(first.status).toBe(402);
    const again = await send(token, key, { fail: 'funds' });
    expect(again.status).toBe(402);
    expect(again.headers['idempotent-replayed']).toBe('true');

    const crashKey = randomUUID();
    expect((await send(token, crashKey, { fail: 'crash' })).status).toBe(500);
    const crashAgain = await send(token, crashKey, { fail: 'crash' });
    expect(crashAgain.status).toBe(500);
    expect(crashAgain.headers['idempotent-replayed']).toBe('true');
    expect(runs).toBe(2);
  });

  it('scopes keys to the user', async () => {
    const [a, b] = [await signedInUser(), await signedInUser()];
    const key = randomUUID();
    expect((await send(a.token, key)).status).toBe(201);
    const other = await send(b.token, key);
    expect(other.status).toBe(201);
    expect(other.headers['idempotent-replayed']).toBeUndefined();
    expect(runs).toBe(2);
  });

  it('stores the response encrypted', async () => {
    const { user, token } = await signedInUser();
    const key = randomUUID();
    await send(token, key);
    const row = await prisma.idempotencyKey.findUniqueOrThrow({
      where: { userId_key: { userId: user.id, key } },
    });
    expect(row).toMatchObject({
      status: 'COMPLETED',
      responseStatus: 201,
      route: 'POST /pay',
    });
    expect(row.responseBodyEncrypted).toMatch(/^v1\./);
    expect(row.responseBodyEncrypted).not.toContain('CARD-CODE-1234');
  });

  it('runs again after the key has expired', async () => {
    const { user, token } = await signedInUser();
    const key = randomUUID();
    await send(token, key);
    await prisma.idempotencyKey.update({
      where: { userId_key: { userId: user.id, key } },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });
    const again = await send(token, key);
    expect(again.status).toBe(201);
    expect(again.headers['idempotent-replayed']).toBeUndefined();
    expect(runs).toBe(2);
  });
});
