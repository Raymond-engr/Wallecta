import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createUser,
  deleteUsers,
  truncateAll,
} from '../../../../tests/helpers/factories';
import { describeIntegration } from '../../../../tests/helpers/infra';
import { disconnectPrisma, prisma } from '../../../config/prisma';
import { disconnectRedis, redis } from '../../../config/redis';
import type { ProviderOutcome } from '../../../providers/types';
import { fakePayments } from '../../../providers/payments';
import { balances, D, expectLedgerIntact, key, makeUser } from './kit';
import { registerStatusResolver } from '../wallet.resolvers';
import { reserveDebit } from '../wallet.service';
import { beginProviderCall } from '../wallet.settlement';
import { sweepSettlements } from '../wallet.sweeper';

vi.mock('../../../common/utils/telegram', () => ({
  alertOps: vi.fn().mockResolvedValue(undefined),
}));
vi.mock('../../../queues', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  enqueueNotification: vi.fn().mockResolvedValue(undefined),
}));
import { alertOps } from '../../../common/utils/telegram';

let answer: ProviderOutcome | Error = { status: 'pending' };
const asked = vi.fn();
registerStatusResolver('BILLS', (t) => {
  asked(t.reference);
  return answer instanceof Error
    ? Promise.reject(answer)
    : Promise.resolve(answer);
});

const made: string[] = [];
const MIN = 60_000;
const later = (ms: number) => new Date(Date.now() + ms);
const open = async (money = '5000.00') => {
  const u = await makeUser({ money: { AVAILABLE: money } });
  made.push(u.id);
  const t = await reserveDebit({
    userId: u.id,
    category: 'BILLS',
    amount: D('1000.00'),
    idempotencyKey: key(),
  });
  return { u, t };
};
const row = (id: string) =>
  prisma.transaction.findUniqueOrThrow({ where: { id } });
const age = (id: string, ms: number) =>
  prisma.transaction.update({
    where: { id },
    data: { createdAt: new Date(Date.now() - ms) },
  });

beforeEach(async () => {
  await redis.del('wallet:no-resolver:FLIGHT');
  await truncateAll();
  answer = { status: 'pending' };
  asked.mockClear();
  fakePayments.control.reset();
  vi.mocked(alertOps).mockClear();
});
afterAll(async () => {
  await deleteUsers(made);
  await disconnectPrisma();
  await disconnectRedis();
});

describe('registerStatusResolver', () => {
  it('accepts the same function again and refuses a different one for the same category', () => {
    const fn = () => Promise.resolve<ProviderOutcome>({ status: 'pending' });
    registerStatusResolver('ESIM', fn);
    expect(() => registerStatusResolver('ESIM', fn)).not.toThrow();
    expect(() =>
      registerStatusResolver('ESIM', () =>
        Promise.resolve<ProviderOutcome>({ status: 'pending' })
      )
    ).toThrow(/already registered/);
  });
});

describeIntegration('settlement sweeper', () => {
  it('asks about a PROCESSING order only once it is due, and applies the answer', async () => {
    const { t } = await open();
    await beginProviderCall(t.id);
    await sweepSettlements(later(10_000));
    expect(asked).not.toHaveBeenCalled();
    answer = { status: 'success', providerRef: 'V-7' };
    await sweepSettlements(later(40_000));
    expect(await row(t.id)).toMatchObject({
      status: 'SUCCESS',
      providerRef: 'V-7',
    });
    await expectLedgerIntact();
  });

  it('a definite no releases the hold', async () => {
    const { u, t } = await open();
    await beginProviderCall(t.id);
    answer = { status: 'failed', reason: 'Vendor declined' };
    await sweepSettlements(later(40_000));
    expect(await row(t.id)).toMatchObject({ status: 'FAILED' });
    expect(await balances(u.id)).toMatchObject({
      available: '5000.00',
      locked: '0.00',
    });
  });

  it('pending and a resolver that throws never refund; the wait backs off 1m, 2m, 5m, 15m, 15m', async () => {
    const { u, t } = await open();
    await beginProviderCall(t.id);
    const waits: number[] = [];
    for (let i = 0; i < 5; i += 1) {
      answer = i === 1 ? new Error('vendor down') : { status: 'pending' };
      // The sweeper is told it is later; the next due time is stamped from the real clock.
      await sweepSettlements(later(16 * MIN * (i + 1)));
      const r = await row(t.id);
      waits.push(Math.round((r.nextRequeryAt!.getTime() - Date.now()) / MIN));
    }
    expect(waits).toEqual([1, 2, 5, 15, 15]);
    expect((await row(t.id)).requeryCount).toBe(5);
    expect(await balances(u.id)).toMatchObject({
      available: '4000.00',
      locked: '1000.00',
    });
  });

  it('a category with no resolver is reported once a day, and its money stays held', async () => {
    const u = await makeUser({ money: { AVAILABLE: '5000.00' } });
    made.push(u.id);
    const t = await reserveDebit({
      userId: u.id,
      category: 'FLIGHT',
      amount: D('1000.00'),
      idempotencyKey: key(),
    });
    await beginProviderCall(t.id);
    await sweepSettlements(later(40_000));
    expect(alertOps).toHaveBeenCalledWith(
      expect.stringMatching(/No status resolver/),
      expect.any(Array),
      expect.any(String)
    );
    expect(await row(t.id)).toMatchObject({ status: 'PROCESSING' });
    expect((await balances(u.id)).locked).toBe('1000.00');
    // Swept again (the order is still open): the standing condition is not announced a second time.
    await prisma.transaction.update({
      where: { id: t.id },
      data: { nextRequeryAt: new Date(Date.now() - 1000) },
    });
    await sweepSettlements(later(40_000));
    expect(alertOps).toHaveBeenCalledTimes(1);
  });

  it('picks up a PENDING order older than 5 minutes with no provider reference, and not a fresh one', async () => {
    const fresh = await open();
    const stale = await open();
    await age(stale.t.id, 6 * MIN);
    answer = { status: 'success' };
    await sweepSettlements();
    expect(await row(fresh.t.id)).toMatchObject({ status: 'PENDING' });
    expect(await row(stale.t.id)).toMatchObject({ status: 'SUCCESS' });
  });

  it('after 24 hours without an answer it flags the order for review, alerts once, and stops asking', async () => {
    const { u, t } = await open();
    await beginProviderCall(t.id);
    await age(t.id, 25 * 60 * MIN);
    await sweepSettlements(later(40_000));
    expect(await row(t.id)).toMatchObject({
      status: 'PROCESSING',
      needsReview: true,
      reviewReason: 'No final answer after 24 hours',
    });
    expect(alertOps).toHaveBeenCalledTimes(1);
    asked.mockClear();
    await sweepSettlements(later(40 * MIN));
    expect(asked).not.toHaveBeenCalled();
    expect(alertOps).toHaveBeenCalledTimes(1);
    expect((await balances(u.id)).locked).toBe('1000.00'); // never refunded by waiting
  });

  it('one row that cannot be settled does not stop the others', async () => {
    // A transaction whose user has no wallet makes settlement throw; it is older, so it is tried first.
    const orphan = await createUser({});
    made.push(orphan.id);
    const broken = await prisma.transaction.create({
      data: {
        userId: orphan.id,
        reference: `WLT-T-${key().slice(0, 8)}`,
        direction: 'DEBIT',
        category: 'BILLS',
        status: 'PROCESSING',
        amountNgn: D('100.00'),
        nextRequeryAt: new Date(Date.now() - MIN),
        createdAt: new Date(Date.now() - 2 * MIN),
      },
    });
    const good = await open();
    await beginProviderCall(good.t.id);
    answer = { status: 'success' };
    await expect(sweepSettlements(later(40_000))).resolves.toBe(2);
    expect((await row(good.t.id)).status).toBe('SUCCESS');
    expect((await row(broken.id)).status).toBe('PROCESSING');
  });

  it('closes an abandoned checkout quietly after a day, but keeps asking slowly before that', async () => {
    const u = await makeUser({});
    made.push(u.id);
    const dep = await prisma.transaction.create({
      data: {
        userId: u.id,
        reference: `WLT-T-${key().slice(0, 8)}`,
        direction: 'CREDIT',
        category: 'DEPOSIT',
        status: 'PENDING',
        amountNgn: D('1000.00'),
      },
    });
    fakePayments.setPayment(dep.reference, { status: 'abandoned' });
    await age(dep.id, 10 * MIN);
    await sweepSettlements();
    const after = await row(dep.id);
    expect(after.status).toBe('PENDING');
    expect(
      Math.round((after.nextRequeryAt!.getTime() - Date.now()) / MIN)
    ).toBe(5);
    await age(dep.id, 25 * 60 * MIN);
    await prisma.transaction.update({
      where: { id: dep.id },
      data: { nextRequeryAt: null },
    });
    await sweepSettlements();
    expect(await row(dep.id)).toMatchObject({
      status: 'FAILED',
      needsReview: false,
    });
    expect(alertOps).not.toHaveBeenCalled();
  });
});
