import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { afterAll, expect, it } from 'vitest';
import { rateLimit, requireAuth } from '../../src/common/middleware';
import { prisma, disconnectPrisma } from '../../src/config/prisma';
import { disconnectRedis, redis } from '../../src/config/redis';
import { buildTestApp } from '../helpers/app';
import { createUser, deleteUsers, signIn } from '../helpers/factories';
import { describeIntegration } from '../helpers/infra';

const userIds: string[] = [];
const bucket = (label: string) => `${label}-${randomUUID().slice(0, 8)}`;

const loginBucket = bucket('login');
const otpBucket = bucket('otp');
const userBucket = bucket('user');

const app = buildTestApp((a) => {
  a.get('/me', requireAuth, (req, res) => {
    res.json({ auth: req.auth });
  });
  a.post(
    '/login',
    rateLimit({ name: loginBucket, limit: 3, windowSec: 60, by: 'ip' }),
    (_req, res) => {
      res.json({ ok: true });
    }
  );
  a.post(
    '/otp',
    rateLimit({ name: otpBucket, limit: 1, windowSec: 60, by: 'ip' }),
    (_req, res) => {
      res.json({ ok: true });
    }
  );
  a.get(
    '/money',
    rateLimit({ name: userBucket, limit: 2, windowSec: 60, by: 'user' }),
    (_req, res) => {
      res.json({ ok: true });
    }
  );
});

afterAll(async () => {
  const keys = await redis.keys('rl:*');
  const mine = keys.filter((k) =>
    [loginBucket, otpBucket, userBucket].some((b) => k.startsWith(`rl:${b}:`))
  );
  if (mine.length > 0) await redis.del(...mine);
  await deleteUsers(userIds);
  await disconnectPrisma();
  await disconnectRedis();
});

const code = (res: { body: unknown }) =>
  (res.body as { error?: { code: string } }).error?.code;

describeIntegration('requireAuth', () => {
  it('sets req.auth from the token, with role and tier read from the database', async () => {
    const user = await createUser({ kycTier: 1 });
    userIds.push(user.id);
    const { token, sessionId } = await signIn(user);
    await prisma.user.update({
      where: { id: user.id },
      data: { kycTier: 2, role: 'FINANCE_OPS' },
    });

    const res = await request(app)
      .get('/me')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      auth: {
        userId: user.id,
        role: 'FINANCE_OPS',
        kycTier: 2,
        sessionId,
        isReviewSandbox: false,
      },
    });
  });

  it('answers 401 for a missing header, a bad token, or the wrong scheme', async () => {
    const user = await createUser();
    userIds.push(user.id);
    const { token } = await signIn(user);
    for (const header of [
      undefined,
      'Bearer garbage',
      `Basic ${token}`,
      'Bearer ',
    ]) {
      const req = request(app).get('/me');
      const res = await (header ? req.set('Authorization', header) : req);
      expect(res.status).toBe(401);
      expect(code(res)).toBe('UNAUTHORIZED');
    }
  });

  it('answers 401 once the session is revoked in Redis (logout)', async () => {
    const user = await createUser();
    userIds.push(user.id);
    const { token, sessionId } = await signIn(user);
    expect(
      (await request(app).get('/me').set('Authorization', `Bearer ${token}`))
        .status
    ).toBe(200);
    await redis.del(`session:${sessionId}`);
    expect(
      (await request(app).get('/me').set('Authorization', `Bearer ${token}`))
        .status
    ).toBe(401);
  });

  it('answers 403 ACCOUNT_SUSPENDED, and 401 for a deleted or unknown user', async () => {
    const suspended = await createUser({ isSuspended: true });
    const deleted = await createUser({ deletedAt: new Date() });
    userIds.push(suspended.id, deleted.id);
    const asSuspended = await request(app)
      .get('/me')
      .set('Authorization', `Bearer ${(await signIn(suspended)).token}`);
    expect(asSuspended.status).toBe(403);
    expect(code(asSuspended)).toBe('ACCOUNT_SUSPENDED');
    expect(
      (
        await request(app)
          .get('/me')
          .set('Authorization', `Bearer ${(await signIn(deleted)).token}`)
      ).status
    ).toBe(401);
    const ghost = { id: randomUUID(), role: 'USER' as const };
    expect(
      (
        await request(app)
          .get('/me')
          .set('Authorization', `Bearer ${(await signIn(ghost)).token}`)
      ).status
    ).toBe(401);
  });
});

describeIntegration('rateLimit', () => {
  it('answers 429 RATE_LIMITED, never 401, with Retry-After', async () => {
    for (let i = 0; i < 3; i += 1)
      expect((await request(app).post('/login')).status).toBe(200);
    const res = await request(app).post('/login');
    expect(res.status).toBe(429);
    expect(code(res)).toBe('RATE_LIMITED');
    expect(Number(res.headers['retry-after'])).toBeGreaterThan(0);
  });

  it('keeps a separate counter per bucket name', async () => {
    expect((await request(app).post('/otp')).status).toBe(200);
    expect((await request(app).post('/otp')).status).toBe(429);
    const other = await request(app).post('/login');
    expect(other.status).toBe(429); // login bucket is exhausted from the test above, otp did not reset it
  });

  it('counts per user for by: "user", and falls back to the IP without a valid token', async () => {
    const [a, b] = [await createUser(), await createUser()];
    userIds.push(a.id, b.id);
    const tokenA = (await signIn(a)).token;
    const tokenB = (await signIn(b)).token;
    const hit = (token?: string) => {
      const req = request(app).get('/money');
      return token ? req.set('Authorization', `Bearer ${token}`) : req;
    };
    expect((await hit(tokenA)).status).toBe(200);
    expect((await hit(tokenA)).status).toBe(200);
    expect((await hit(tokenA)).status).toBe(429);
    expect((await hit(tokenB)).status).toBe(200);
    expect((await hit('forged.token.value')).status).toBe(200);
    expect((await hit()).status).toBe(200);
    expect((await hit()).status).toBe(429);
  });

  it('stores counters in Redis, so a new app instance sees them', async () => {
    const keys = await redis.keys(`rl:${loginBucket}:*`);
    expect(keys.length).toBeGreaterThan(0);
  });
});
