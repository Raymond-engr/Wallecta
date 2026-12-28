import type { Worker } from 'bullmq';
import { afterAll, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { deleteUsers, truncateAll } from '../../../../tests/helpers/factories';
import { describeIntegration } from '../../../../tests/helpers/infra';
import { disconnectPrisma, prisma } from '../../../config/prisma';
import { disconnectRedis } from '../../../config/redis';
import { JOBS, QUEUES, closeQueues, enqueue, getQueue } from '../../../queues';
import { D, key, makeUser } from './kit';
import { WALLET_JOBS, WALLET_QUEUE } from '../wallet.jobs';
import { registerStatusResolver } from '../wallet.resolvers';
import { reserveDebit } from '../wallet.service';
import { beginProviderCall } from '../wallet.settlement';
import { walletModule } from '../index';

vi.mock('../../../common/utils/telegram', () => ({
  alertOps: vi.fn().mockResolvedValue(undefined),
}));
import { alertOps } from '../../../common/utils/telegram';

registerStatusResolver('BILLS', () => Promise.resolve({ status: 'success' }));

let workers: Worker[] = [];
const made: string[] = [];

const until = async (check: () => Promise<boolean> | boolean, ms = 10_000) => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await check()) return;
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  throw new Error('Timed out waiting for condition');
};
const open = async () => {
  const u = await makeUser({ money: { AVAILABLE: '5000.00' } });
  made.push(u.id);
  const t = await reserveDebit({
    userId: u.id,
    category: 'BILLS',
    amount: D('1000.00'),
    idempotencyKey: key(),
  });
  await beginProviderCall(t.id);
  // Due now, so the sweep does not have to wait out the first 30 seconds.
  await prisma.transaction.update({
    where: { id: t.id },
    data: { nextRequeryAt: new Date(Date.now() - 1000) },
  });
  return t;
};
const status = async (id: string) =>
  (await prisma.transaction.findUniqueOrThrow({ where: { id } })).status;

beforeAll(async () => {
  await getQueue(QUEUES.settlement).obliterate({ force: true });
  await getQueue(WALLET_QUEUE).obliterate({ force: true });
  // Started exactly as src/worker.ts does it, through the module.
  workers = walletModule.startWorkers?.() ?? [];
});
beforeEach(async () => {
  await truncateAll();
  vi.mocked(alertOps).mockClear();
});
afterAll(async () => {
  await Promise.all(workers.map((w) => w.close()));
  await closeQueues();
  await deleteUsers(made);
  await disconnectPrisma();
  await disconnectRedis();
});

describeIntegration('wallet workers (a real BullMQ worker)', () => {
  it('schedules the settlement sweep and the two daily checks', async () => {
    const settlement = await getQueue(QUEUES.settlement).getJobSchedulers();
    const checks = await getQueue(WALLET_QUEUE).getJobSchedulers();
    expect(settlement.map((s) => s.key)).toContain('settlement-sweep');
    expect(checks.map((s) => s.key).sort()).toEqual([
      'wallet-ledger-check',
      'wallet-revenue-check',
    ]);
    const daily = checks.find((s) => s.key === 'wallet-ledger-check');
    expect(daily).toMatchObject({ pattern: '30 3 * * *', tz: 'Africa/Lagos' });
  });

  it('a sweep job settles a due order through the registered resolver', async () => {
    const t = await open();
    await enqueue(QUEUES.settlement, JOBS.settlement.sweep, {});
    await until(async () => (await status(t.id)) === 'SUCCESS');
  });

  it('a requery job settles one named order', async () => {
    const t = await open();
    await enqueue(QUEUES.settlement, JOBS.settlement.requery, {
      transactionId: t.id,
    });
    await until(async () => (await status(t.id)) === 'SUCCESS');
  });

  it('the ledger check job alerts ops when a balance differs from its ledger', async () => {
    const u = await makeUser({ money: { AVAILABLE: '100.00' } });
    made.push(u.id);
    await prisma.wallet.update({
      where: { userId: u.id },
      data: { availableBalance: D('101.00') },
    });
    await enqueue(WALLET_QUEUE, WALLET_JOBS.ledgerCheck, {});
    await until(() => vi.mocked(alertOps).mock.calls.length > 0);
    expect(alertOps).toHaveBeenCalledWith(
      expect.stringMatching(/ledger/),
      expect.any(Array),
      'ledger-check'
    );
  });
});
