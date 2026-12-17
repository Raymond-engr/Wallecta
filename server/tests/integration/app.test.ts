import { createHmac, randomUUID } from 'node:crypto';
import { Router } from 'express';
import request from 'supertest';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { createApp } from '../../src/app';
import {
  getValidated,
  idempotent,
  rateLimit,
  requireAuth,
  requirePin,
  requireRole,
  validate,
} from '../../src/common/middleware';
import type { AppModule } from '../../src/common/types/app-module';
import { toMoneyString, moneySchema } from '../../src/common/utils/money';
import { sendSuccess } from '../../src/common/utils/response';
import { env } from '../../src/config/env';
import { disconnectPrisma, prisma } from '../../src/config/prisma';
import { disconnectRedis, redis } from '../../src/config/redis';
import { closeQueues } from '../../src/queues';
import { createUser, deleteUsers, signIn } from '../helpers/factories';
import { describeIntegration } from '../helpers/infra';

let runs = 0;
const paySchemas = { body: z.object({ amount: moneySchema }) };
const bucket = `demo-${randomUUID().slice(0, 8)}`;

const demo = Router();
// The order of ARCHITECTURE section 5, end to end.
demo.post(
  '/pay',
  rateLimit({ name: bucket, limit: 100, windowSec: 60, by: 'user' }),
  requireAuth,
  validate(paySchemas),
  requirePin,
  idempotent(),
  (req, res) => {
    const { body } = getValidated(req, paySchemas);
    runs += 1;
    sendSuccess(res, {
      message: 'Paid',
      status: 201,
      data: { amount: toMoneyString(body.amount) },
    });
  }
);
const staff = Router();
staff.get('/ping', (_req, res) => sendSuccess(res, { message: 'pong' }));
staff.get('/finance-only', requireRole('FINANCE_OPS'), (_req, res) =>
  sendSuccess(res, { message: 'money' })
);
const demoModule: AppModule = {
  name: 'demo',
  routes: [{ path: '/demo', router: demo }],
  adminRoutes: [{ path: '/demo', router: staff }],
};

const app = createApp({ modules: [demoModule] });
const userIds: string[] = [];
const PIN = '482915';

afterAll(async () => {
  await deleteUsers(userIds);
  await closeQueues();
  await disconnectPrisma();
  await disconnectRedis();
});

beforeAll(() => {
  runs = 0;
});

async function account(overrides: Parameters<typeof createUser>[0] = {}) {
  const user = await createUser({ pin: PIN, ...overrides });
  userIds.push(user.id);
  return { user, auth: `Bearer ${(await signIn(user)).token}` };
}
const errorCode = (res: { body: unknown }) =>
  (res.body as { error: { code: string } }).error.code;

describeIntegration('health, errors and headers', () => {
  it('/health answers OK without a token and without the API prefix', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ success: true, data: { status: 'ok' } });
    expect(res.headers.ratelimit).toBeUndefined();
  });

  it('/health says which dependency is down', async () => {
    vi.spyOn(redis, 'ping').mockRejectedValueOnce(
      new Error('connection refused')
    );
    const res = await request(app).get('/health');
    expect(res.status).toBe(500);
    expect(res.body).toMatchObject({
      error: {
        code: 'INTERNAL_ERROR',
        details: [{ field: 'redis', message: 'down' }],
      },
    });
    vi.spyOn(prisma, '$queryRaw').mockRejectedValueOnce(new Error('db down'));
    expect((await request(app).get('/health')).body).toMatchObject({
      error: { details: [{ field: 'database' }] },
    });
  });

  it('answers an unknown route and bad JSON with the error envelope', async () => {
    const missing = await request(app).get('/api/v1/nothing-here');
    expect(missing.status).toBe(404);
    expect(missing.body).toEqual({
      success: false,
      message: 'Route not found',
      error: { code: 'NOT_FOUND' },
    });
    const broken = await request(app)
      .post('/api/v1/demo/pay')
      .set('Content-Type', 'application/json')
      .send('{"amount":');
    expect(broken.status).toBe(400);
    expect(errorCode(broken)).toBe('VALIDATION_ERROR');
  });

  it('sets security headers, no X-Powered-By, no caching, and a request id', async () => {
    const res = await request(app).get('/health');
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['strict-transport-security']).toContain(
      'max-age=31536000'
    );
    expect(res.headers['cache-control']).toBe('no-store');
    expect(res.headers['x-request-id']).toBeTruthy();
  });

  it('allows the listed browser origins only, and the custom request headers', async () => {
    const preflight = await request(app)
      .options('/api/v1/demo/pay')
      .set('Origin', 'https://app.wallecta.test')
      .set('Access-Control-Request-Method', 'POST')
      .set(
        'Access-Control-Request-Headers',
        'idempotency-key,x-transaction-pin,authorization,x-app-surface'
      );
    expect(preflight.status).toBe(204);
    expect(preflight.headers['access-control-allow-origin']).toBe(
      'https://app.wallecta.test'
    );
    expect(preflight.headers['access-control-allow-credentials']).toBe('true');
    expect(
      preflight.headers['access-control-allow-headers']?.toLowerCase()
    ).toContain('idempotency-key');

    const evil = await request(app)
      .get('/health')
      .set('Origin', 'https://evil.test');
    expect(evil.headers['access-control-allow-origin']).toBeUndefined();
    expect((await request(app).get('/health')).status).toBe(200); // no Origin: mobile app, vendors
  });
});

describeIntegration('the money route order, end to end', () => {
  const send = (
    auth: string,
    key: string,
    pin: string | undefined,
    body: object = { amount: '2500.00' }
  ) => {
    const req = request(app)
      .post('/api/v1/demo/pay')
      .set('Authorization', auth)
      .set('Idempotency-Key', key);
    return (pin ? req.set('x-transaction-pin', pin) : req).send(body);
  };

  it('runs once, replays on retry, and reports the global rate limit header', async () => {
    const { auth } = await account();
    const key = randomUUID();
    runs = 0;
    const first = await send(auth, key, PIN);
    expect(first.status).toBe(201);
    expect(first.body).toMatchObject({
      success: true,
      data: { amount: '2500.00' },
    });
    expect(first.headers.ratelimit).toBeDefined();
    const retry = await send(auth, key, PIN);
    expect(retry.headers['idempotent-replayed']).toBe('true');
    expect(runs).toBe(1);
  });

  it('refuses in the documented order: auth, then validation, then PIN, then the key', async () => {
    const { auth } = await account();
    const noToken = await request(app)
      .post('/api/v1/demo/pay')
      .send({ amount: '5.00' });
    expect(errorCode(noToken)).toBe('UNAUTHORIZED');
    expect(
      errorCode(await send(auth, randomUUID(), PIN, { amount: 'abc' }))
    ).toBe('VALIDATION_ERROR');
    expect(errorCode(await send(auth, randomUUID(), undefined))).toBe(
      'PIN_REQUIRED'
    );
    expect(errorCode(await send(auth, randomUUID(), '000000'))).toBe(
      'INVALID_PIN'
    );
    const noKey = await request(app)
      .post('/api/v1/demo/pay')
      .set('Authorization', auth)
      .set('x-transaction-pin', PIN)
      .send({ amount: '5.00' });
    expect(errorCode(noKey)).toBe('IDEMPOTENCY_KEY_REQUIRED');
  });

  it('a suspended user is stopped before anything else', async () => {
    const { auth } = await account({ isSuspended: true });
    const res = await send(auth, randomUUID(), PIN);
    expect(res.status).toBe(403);
    expect(errorCode(res)).toBe('ACCOUNT_SUSPENDED');
  });
});

describeIntegration('admin routes', () => {
  it('need a token, and a staff role', async () => {
    expect((await request(app).get('/api/v1/admin/demo/ping')).status).toBe(
      401
    );
    const { auth: userAuth } = await account();
    const asUser = await request(app)
      .get('/api/v1/admin/demo/ping')
      .set('Authorization', userAuth);
    expect(asUser.status).toBe(403);
    expect(errorCode(asUser)).toBe('FORBIDDEN');
    for (const role of ['KYC_SUPPORT', 'FINANCE_OPS', 'SUPER_ADMIN'] as const) {
      const { auth } = await account({ role });
      expect(
        (
          await request(app)
            .get('/api/v1/admin/demo/ping')
            .set('Authorization', auth)
        ).status
      ).toBe(200);
    }
  });

  it('a route can narrow the role further, and SUPER_ADMIN still passes', async () => {
    const path = '/api/v1/admin/demo/finance-only';
    expect(
      (
        await request(app)
          .get(path)
          .set('Authorization', (await account({ role: 'KYC_SUPPORT' })).auth)
      ).status
    ).toBe(403);
    expect(
      (
        await request(app)
          .get(path)
          .set('Authorization', (await account({ role: 'FINANCE_OPS' })).auth)
      ).status
    ).toBe(200);
    expect(
      (
        await request(app)
          .get(path)
          .set('Authorization', (await account({ role: 'SUPER_ADMIN' })).auth)
      ).status
    ).toBe(200);
  });
});

describeIntegration('webhooks through the real app', () => {
  it('verify against the raw body, ahead of the JSON parser, with no rate limit header', async () => {
    const raw = JSON.stringify({
      event: 'charge.success',
      data: { id: randomUUID(), reference: 'r' },
    });
    const signature = createHmac('sha512', env.PAYSTACK_SECRET_KEY ?? '')
      .update(raw)
      .digest('hex');
    const ok = await request(app)
      .post('/api/webhooks/paystack')
      .set('Content-Type', 'application/json')
      .set('x-paystack-signature', signature)
      .send(raw);
    expect(ok.status).toBe(200);
    expect(ok.headers.ratelimit).toBeUndefined();
    const pretty = JSON.stringify(JSON.parse(raw), null, 2);
    const reformatted = await request(app)
      .post('/api/webhooks/paystack')
      .set('Content-Type', 'application/json')
      .set('x-paystack-signature', signature)
      .send(pretty);
    expect(reformatted.status).toBe(401);
  });
});
