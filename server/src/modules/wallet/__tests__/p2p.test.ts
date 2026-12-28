import { afterAll, expect, it, vi } from 'vitest';
import { deleteUsers } from '../../../../tests/helpers/factories';
import { describeIntegration } from '../../../../tests/helpers/infra';
import { disconnectPrisma, prisma } from '../../../config/prisma';
import { disconnectRedis } from '../../../config/redis';
import { balances, D, expectLedgerIntact, key, makeUser } from './kit';
import { transferP2P } from '../wallet.p2p';

vi.mock('../../../common/utils/telegram', () => ({
  alertOps: vi.fn().mockResolvedValue(undefined),
}));
const queued = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));
vi.mock('../../../queues', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  enqueueNotification: queued,
}));

const made: string[] = [];
const user = async (o: Parameters<typeof makeUser>[0]) => {
  const u = await makeUser(o);
  made.push(u.id);
  return u;
};
const send = (from: string, to: string, amount: string, extra: object = {}) =>
  transferP2P({
    fromUserId: from,
    toUserId: to,
    amount: D(amount),
    idempotencyKey: key(),
    ...extra,
  });

afterAll(async () => {
  await deleteUsers(made);
  await disconnectPrisma();
  await disconnectRedis();
});

describeIntegration('transferP2P', () => {
  it('moves money between wallets as two finished transactions that point at each other', async () => {
    const a = await user({ money: { AVAILABLE: '1000.00' } });
    const b = await user({});
    const { debit, credit } = await send(a.id, b.id, '300.00', {
      note: 'lunch',
    });
    expect(debit).toMatchObject({
      userId: a.id,
      direction: 'DEBIT',
      category: 'P2P',
      status: 'SUCCESS',
      counterpartyUserId: b.id,
    });
    expect(credit).toMatchObject({
      userId: b.id,
      direction: 'CREDIT',
      status: 'SUCCESS',
      counterpartyUserId: a.id,
    });
    expect((await balances(a.id)).available).toBe('700.00');
    expect((await balances(b.id)).available).toBe('300.00');
    expect(debit.metadata).toEqual({ note: 'lunch' });
    expect(queued).toHaveBeenCalledWith(
      expect.objectContaining({ userId: b.id, type: 'P2P_RECEIVED' })
    );
    await expectLedgerIntact();
  });

  it('the same key returns the same pair and moves the money once', async () => {
    const a = await user({ money: { AVAILABLE: '1000.00' } });
    const b = await user({});
    const k = key();
    const first = await send(a.id, b.id, '100.00', { idempotencyKey: k });
    const again = await Promise.all([
      send(a.id, b.id, '100.00', { idempotencyKey: k }),
      send(a.id, b.id, '100.00', { idempotencyKey: k }),
    ]);
    for (const r of again) {
      expect(r.debit.id).toBe(first.debit.id);
      expect(r.credit.id).toBe(first.credit.id);
    }
    expect((await balances(a.id)).available).toBe('900.00');
    expect((await balances(b.id)).available).toBe('100.00');
  });

  it('only available money can be sent', async () => {
    const a = await user({
      money: { RESTRICTED: '1000.00', BONUS: '1000.00', AVAILABLE: '5.00' },
    });
    const b = await user({});
    await expect(send(a.id, b.id, '100.00')).rejects.toMatchObject({
      code: 'INSUFFICIENT_FUNDS',
    });
    expect((await balances(b.id)).available).toBe('0.00');
  });

  it('rejects yourself, Tier 0, and amounts that are not money', async () => {
    const a = await user({ money: { AVAILABLE: '1000.00' } });
    const t0 = await user({ tier: 0, money: { AVAILABLE: '1000.00' } });
    const b = await user({});
    await expect(send(a.id, a.id, '10.00')).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
    });
    await expect(send(t0.id, b.id, '10.00')).rejects.toMatchObject({
      code: 'KYC_TIER_REQUIRED',
    });
    await expect(send(a.id, b.id, '0')).rejects.toMatchObject({
      code: 'INTERNAL_ERROR',
    });
  });

  it('treats a deleted, suspended, staff or missing recipient as not found', async () => {
    const a = await user({ money: { AVAILABLE: '1000.00' } });
    const gone = await user({ deleted: true });
    const suspended = await user({ suspended: true });
    for (const id of [
      gone.id,
      suspended.id,
      '019c0000-0000-7000-8000-000000000000',
    ])
      await expect(send(a.id, id, '10.00')).rejects.toMatchObject({
        code: 'NOT_FOUND',
      });
    const staff = await user({});
    await prisma.user.update({
      where: { id: staff.id },
      data: { role: 'KYC_SUPPORT' },
    });
    await expect(send(a.id, staff.id, '10.00')).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
  });

  it('keeps review sandbox accounts apart from normal ones, in both directions', async () => {
    const sandbox = await user({
      sandbox: true,
      money: { AVAILABLE: '1000.00' },
    });
    const sandbox2 = await user({ sandbox: true });
    const normal = await user({ money: { AVAILABLE: '1000.00' } });
    await expect(send(sandbox.id, normal.id, '10.00')).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
    await expect(send(normal.id, sandbox.id, '10.00')).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
    await expect(send(sandbox.id, sandbox2.id, '10.00')).resolves.toBeTruthy();
  });

  it('counts against the sender daily limit', async () => {
    const a = await user({ tier: 1, money: { AVAILABLE: '900000.00' } });
    const b = await user({});
    await send(a.id, b.id, '400000.00');
    await expect(send(a.id, b.id, '150000.00')).rejects.toMatchObject({
      code: 'LIMIT_EXCEEDED',
    });
  });

  it('does not deadlock or lose money when people pay each other at the same moment', async () => {
    const a = await user({ money: { AVAILABLE: '10000.00' } });
    const b = await user({ money: { AVAILABLE: '10000.00' } });
    const c = await user({ money: { AVAILABLE: '10000.00' } });
    const jobs: Promise<unknown>[] = [];
    for (let i = 0; i < 10; i += 1) {
      jobs.push(
        send(a.id, b.id, '10.00'),
        send(b.id, a.id, '10.00'),
        send(b.id, c.id, '5.00'),
        send(c.id, a.id, '5.00')
      );
    }
    await Promise.all(jobs);
    const total = await Promise.all(
      [a, b, c].map(async (u) => D((await balances(u.id)).available))
    );
    expect(total.reduce((s, v) => s.add(v), D(0)).toFixed(2)).toBe('30000.00');
    await expectLedgerIntact();
  });
});
