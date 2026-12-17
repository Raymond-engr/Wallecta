import { createHmac, randomUUID } from 'node:crypto';
import express from 'express';
import request from 'supertest';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import type { WebhookEvent } from '../../src/generated/prisma/client';

const { alertOps } = vi.hoisted(() => ({
  alertOps: vi.fn().mockResolvedValue(undefined),
}));
vi.mock('../../src/common/utils/telegram', () => ({ alertOps }));

import { errorHandler, notFound } from '../../src/common/middleware';
import { env } from '../../src/config/env';
import { disconnectPrisma, prisma } from '../../src/config/prisma';
import { disconnectRedis } from '../../src/config/redis';
import {
  setWebhookHandlerSource,
  sweepWebhookEvents,
  webhookIngressRouter,
  webhooksModule,
} from '../../src/modules/webhooks';
import { closeQueues, getQueue } from '../../src/queues';
import { describeIntegration } from '../helpers/infra';

const app = express();
app.use(
  '/api/webhooks',
  express.raw({ type: () => true, limit: '128kb' }),
  webhookIngressRouter
);
app.use(notFound);
app.use(errorHandler);

const calls: string[] = [];
// State is kept per event: old events left by earlier runs are swept and re-run too.
const flakyTries = new Map<string, number>();
const createdIds: string[] = [];

setWebhookHandlerSource(() => [
  {
    provider: 'PAYSTACK',
    handle: (event: WebhookEvent) => {
      const mode = (event.payload as { data: { mode: string } }).data.mode;
      calls.push(`${mode}:${event.id}`);
      if (mode === 'ignore') return Promise.resolve('ignored' as const);
      if (mode === 'throw') return Promise.reject(new Error('handler blew up'));
      if (mode === 'flaky') {
        const tries = (flakyTries.get(event.id) ?? 0) + 1;
        flakyTries.set(event.id, tries);
        return tries < 2
          ? Promise.reject(new Error('first try fails'))
          : Promise.resolve('handled' as const);
      }
      return Promise.resolve('handled' as const);
    },
  },
]);

const secret = env.PAYSTACK_SECRET_KEY ?? '';
const sign = (raw: string) =>
  createHmac('sha512', secret).update(raw).digest('hex');
const payload = (mode: string, id = randomUUID()) => {
  createdIds.push(id);
  return JSON.stringify({
    event: 'charge.success',
    data: { id, reference: id, mode },
  });
};
const post = (provider: string, raw: string, signature = sign(raw)) =>
  request(app)
    .post(`/api/webhooks/${provider}`)
    .set('Content-Type', 'application/json')
    .set('x-paystack-signature', signature)
    .send(raw);
const rowFor = (id: string) =>
  prisma.webhookEvent.findFirst({
    where: { provider: 'PAYSTACK', eventId: `charge.success:${id}` },
  });
const until = async (check: () => Promise<boolean>, ms = 15000) => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await check()) return;
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error('Timed out waiting for condition');
};
const idOf = (raw: string) =>
  (JSON.parse(raw) as { data: { id: string } }).data.id;

const alertsFor = (rowId: string) =>
  alertOps.mock.calls.filter((call) => JSON.stringify(call).includes(rowId));

beforeAll(async () => {
  // Leftovers from earlier runs would be swept and re-run by the sweeper test below.
  await prisma.webhookEvent.deleteMany({
    where: { createdAt: { lt: new Date(Date.now() - 60_000) } },
  });
  webhooksModule.startWorkers?.();
});

afterAll(async () => {
  await prisma.webhookEvent.deleteMany({
    where: { eventId: { in: createdIds.map((id) => `charge.success:${id}`) } },
  });
  await closeQueues();
  await disconnectPrisma();
  await disconnectRedis();
});

describeIntegration('webhook ingest', () => {
  it('stores a signed event once, queues it, and answers 200', async () => {
    const raw = payload('ok');
    const res = await post('paystack', raw);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      success: true,
      data: { duplicate: false },
    });
    const row = await rowFor(idOf(raw));
    expect(row).toMatchObject({
      provider: 'PAYSTACK',
      eventType: 'charge.success',
    });
    expect(
      await getQueue('webhooks').getJob(`webhook-${row?.id ?? ''}-a0`)
    ).toBeDefined();
  });

  it('answers 401 and stores nothing for a bad or missing signature', async () => {
    const raw = payload('ok');
    expect((await post('paystack', raw, 'f'.repeat(128))).status).toBe(401);
    expect((await post('paystack', raw, '')).status).toBe(401);
    expect((await post('paystack', raw, sign(`${raw} `))).status).toBe(401);
    expect(await rowFor(idOf(raw))).toBeNull();
  });

  it('acknowledges a repeated event without storing or processing it again', async () => {
    const raw = payload('ok');
    await post('paystack', raw);
    const again = await post('paystack', raw);
    expect(again.status).toBe(200);
    expect(again.body).toMatchObject({ data: { duplicate: true } });
    expect(
      await prisma.webhookEvent.count({
        where: { eventId: `charge.success:${idOf(raw)}` },
      })
    ).toBe(1);
  });

  it('handles two identical deliveries that arrive together', async () => {
    const raw = payload('ok');
    const results = await Promise.all([
      post('paystack', raw),
      post('paystack', raw),
      post('paystack', raw),
    ]);
    expect(results.every((r) => r.status === 200)).toBe(true);
    expect(
      results.filter(
        (r) =>
          (r.body as { data: { duplicate: boolean } }).data.duplicate === false
      )
    ).toHaveLength(1);
    expect(
      await prisma.webhookEvent.count({
        where: { eventId: `charge.success:${idOf(raw)}` },
      })
    ).toBe(1);
  });

  it('refuses a signed body that is not JSON, and a body with no recognisable event', async () => {
    expect((await post('paystack', 'not json at all')).status).toBe(400);
    expect(
      (await post('paystack', JSON.stringify({ hello: 'world' }))).status
    ).toBe(400);
    expect(
      (await request(app).post('/api/webhooks/paystack').send()).status
    ).toBe(400);
  });

  it('404 for an unknown provider, 401 for a provider with no verified scheme yet', async () => {
    const raw = payload('ok');
    expect((await post('stripe', raw)).status).toBe(404);
    expect((await post('constructor', raw)).status).toBe(404);
    expect((await post('maplerad', raw)).status).toBe(401);
  });
});

describeIntegration('webhook processing', () => {
  it('runs the handler and marks the event PROCESSED, exactly once', async () => {
    const raw = payload('ok');
    await post('paystack', raw);
    await post('paystack', raw);
    await until(async () => (await rowFor(idOf(raw)))?.status === 'PROCESSED');
    const row = await rowFor(idOf(raw));
    expect(row).toMatchObject({ attempts: 1, lastError: null });
    expect(row?.processedAt).toBeInstanceOf(Date);
    expect(calls.filter((c) => c === `ok:${row?.id ?? ''}`)).toHaveLength(1);
  });

  it('marks an event IGNORED when no handler wants it', async () => {
    const raw = payload('ignore');
    await post('paystack', raw);
    await until(async () => (await rowFor(idOf(raw)))?.status === 'IGNORED');
  });

  it('retries a failing handler and finishes when it succeeds', async () => {
    const raw = payload('flaky');
    await post('paystack', raw);
    await until(async () => (await rowFor(idOf(raw)))?.status === 'PROCESSED');
    expect((await rowFor(idOf(raw)))?.attempts).toBe(2);
    expect(alertsFor((await rowFor(idOf(raw)))?.id ?? 'missing')).toHaveLength(
      0
    );
  });

  it('records the error and alerts ops after three failed attempts', async () => {
    const raw = payload('throw');
    await post('paystack', raw);
    await until(
      async () => ((await rowFor(idOf(raw)))?.attempts ?? 0) >= 3,
      20000
    );
    const row = await rowFor(idOf(raw));
    expect(row).toMatchObject({
      status: 'FAILED',
      lastError: 'handler blew up',
    });
    const rowId = row?.id ?? 'missing';
    await until(() => Promise.resolve(alertsFor(rowId).length > 0));
    expect(alertsFor(rowId)[0]?.[0]).toMatch(/Webhook/);
  });

  it('the sweeper queues a stored event that never reached the queue', async () => {
    const id = randomUUID();
    const row = await prisma.webhookEvent.create({
      data: {
        provider: 'PAYSTACK',
        eventId: `charge.success:${id}`,
        eventType: 'charge.success',
        payload: JSON.parse(payload('ok', id)) as object,
        updatedAt: new Date(Date.now() - 10 * 60 * 1000),
      },
    });
    await sweepWebhookEvents();
    await until(
      async () =>
        (await prisma.webhookEvent.findUniqueOrThrow({ where: { id: row.id } }))
          .status === 'PROCESSED'
    );
  });

  it('the sweeper leaves a fresh event alone', async () => {
    const id = randomUUID();
    const row = await prisma.webhookEvent.create({
      data: {
        provider: 'PAYSTACK',
        eventId: `charge.success:${id}`,
        eventType: 'charge.success',
        payload: JSON.parse(payload('ok', id)) as object,
      },
    });
    await sweepWebhookEvents();
    await new Promise((r) => setTimeout(r, 500));
    expect(
      (await prisma.webhookEvent.findUniqueOrThrow({ where: { id: row.id } }))
        .status
    ).toBe('RECEIVED');
  });
});
