import { createHmac } from 'node:crypto';
import request from 'supertest';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';

vi.mock('../../src/common/utils/telegram', () => ({
  alertOps: vi.fn().mockResolvedValue(undefined),
}));

import { createApp } from '../../src/app';
import { env } from '../../src/config/env';
import { disconnectPrisma, prisma } from '../../src/config/prisma';
import { disconnectRedis } from '../../src/config/redis';
import { webhooksModule } from '../../src/modules/webhooks';
import { closeQueues } from '../../src/queues';
import { createUser, truncateAll } from '../helpers/factories';
import { describeIntegration } from '../helpers/infra';

/** The shape Paystack documents: nothing under `data` has an `id` or a `reference`. */
const assigned = (email: string, accountNumber: string) => ({
  event: 'dedicatedaccount.assign.success',
  data: {
    customer: { id: 100110, email, customer_code: 'CUS_hcekca0j0bbg2m4' },
    dedicated_account: {
      bank: { name: 'Test Bank', id: 20, slug: 'test-bank' },
      account_name: 'PAYSTACK/John Doe',
      account_number: accountNumber,
      assigned: true,
      currency: 'NGN',
    },
    identification: { status: 'success' },
  },
});

function post(body: unknown) {
  const raw = JSON.stringify(body);
  const signature = createHmac('sha512', env.PAYSTACK_SECRET_KEY ?? '')
    .update(raw)
    .digest('hex');
  return request(createApp())
    .post('/api/webhooks/paystack')
    .set('Content-Type', 'application/json')
    .set('x-paystack-signature', signature)
    .send(raw);
}

let stop: () => Promise<unknown> = () => Promise.resolve();
beforeAll(async () => {
  await truncateAll();
  const workers = webhooksModule.startWorkers?.() ?? [];
  stop = () => Promise.all(workers.map((w) => w.close()));
});
afterAll(async () => {
  await stop();
  await truncateAll();
  await closeQueues();
  await disconnectPrisma();
  await disconnectRedis();
});

describeIntegration('dedicated-account assignment webhooks', () => {
  it('accepts a success event and stores the account once', async () => {
    const user = await createUser();
    await prisma.user.update({
      where: { id: user.id },
      data: { email: 'johndoe@test.com' },
    });
    const event = assigned('johndoe@test.com', '1234567890');

    const first = await post(event);
    expect(first.status).toBe(200);
    await vi.waitFor(
      async () =>
        expect(
          await prisma.virtualBankAccount.findFirst({
            where: { userId: user.id },
          })
        ).toMatchObject({ accountNumber: '1234567890' }),
      { timeout: 10_000 }
    );

    expect((await post(event)).status).toBe(200);
    expect(await prisma.webhookEvent.count()).toBe(1);
  });

  it('accepts a failed assignment, and keeps a different one apart', async () => {
    const failed = (code: string) => ({
      event: 'dedicatedaccount.assign.failed',
      data: {
        customer: { email: 'x@test.com', customer_code: code },
        dedicated_account: null,
        identification: { status: 'failed' },
      },
    });
    expect((await post(failed('CUS_a'))).status).toBe(200);
    expect((await post(failed('CUS_b'))).status).toBe(200);
    expect(
      await prisma.webhookEvent.count({
        where: { eventType: 'dedicatedaccount.assign.failed' },
      })
    ).toBe(2);
  });
});
