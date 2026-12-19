import { afterAll, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { deleteUsers } from '../../../../tests/helpers/factories';
import { describeIntegration } from '../../../../tests/helpers/infra';
import { disconnectPrisma, prisma } from '../../../config/prisma';
import { disconnectRedis } from '../../../config/redis';
import {
  balances,
  D,
  expectLedgerIntact,
  key,
  ledgerOf,
  makeUser,
} from './kit';
import { reserveDebit } from '../wallet.service';
import {} from '../wallet.settlement';

vi.mock('../../../common/utils/telegram', () => ({
  alertOps: vi.fn().mockResolvedValue(undefined),
}));
import { alertOps } from '../../../common/utils/telegram';

const made: string[] = [];
const user = async (o: Parameters<typeof makeUser>[0]) => {
  const u = await makeUser(o);
  made.push(u.id);
  return u;
};
const buy = (userId: string, amount: string, extra: object = {}) =>
  reserveDebit({
    userId,
    category: 'BILLS',
    amount: D(amount),
    idempotencyKey: key(),
    ...extra,
  });

beforeAll(() => undefined);
beforeEach(() => vi.mocked(alertOps).mockClear());
afterAll(async () => {
  await deleteUsers(made);
  await disconnectPrisma();
  await disconnectRedis();
});

describeIntegration('reserveDebit', () => {
  it('spends restricted money before available, and never bonus unless asked', async () => {
    const u = await user({
      money: { RESTRICTED: '300.00', AVAILABLE: '500.00', BONUS: '200.00' },
    });
    const t = await buy(u.id, '600.00');
    expect(t.status).toBe('PENDING');
    expect(await balances(u.id)).toEqual({
      available: '200.00', // 500 - 300
      restricted: '0.00',
      bonus: '200.00',
      locked: '600.00',
    });
    const hold = await prisma.walletHold.findUniqueOrThrow({
      where: { transactionId: t.id },
    });
    expect(hold.fromRestricted.toFixed(2)).toBe('300.00');
    expect(hold.fromAvailable.toFixed(2)).toBe('300.00');
    expect(hold.fromBonus.toFixed(2)).toBe('0.00');
    await expectLedgerIntact();
  });

  it('spends bonus first when the caller allows it', async () => {
    const u = await user({
      money: { RESTRICTED: '100.00', AVAILABLE: '100.00', BONUS: '150.00' },
    });
    const t = await buy(u.id, '200.00', { useBonus: true });
    const hold = await prisma.walletHold.findUniqueOrThrow({
      where: { transactionId: t.id },
    });
    expect(
      [hold.fromBonus, hold.fromRestricted, hold.fromAvailable].map((d) =>
        d.toFixed(2)
      )
    ).toEqual(['150.00', '50.00', '0.00']);
    await expectLedgerIntact();
  });

  it('a withdrawal can only use available money, even when restricted money would cover it', async () => {
    const u = await user({
      money: { RESTRICTED: '1000.00', AVAILABLE: '10.00' },
    });
    await expect(
      reserveDebit({
        userId: u.id,
        category: 'WITHDRAWAL',
        amount: D('100.00'),
        idempotencyKey: key(),
      })
    ).rejects.toMatchObject({ code: 'INSUFFICIENT_FUNDS' });
    expect(await balances(u.id)).toMatchObject({
      available: '10.00',
      restricted: '1000.00',
      locked: '0.00',
    });
  });

  it('holds amount plus fee and writes one deterministic ledger key per leg', async () => {
    const u = await user({ money: { AVAILABLE: '1000.00' } });
    const t = await buy(u.id, '400.00', { fee: D('25.00') });
    expect((await balances(u.id)).locked).toBe('425.00');
    const entries = await ledgerOf(t.id);
    expect(entries.map((e) => e.idempotencyKey).sort()).toEqual(
      [`hold:${t.id}:AVAILABLE:DEBIT`, `hold:${t.id}:LOCKED:CREDIT`].sort()
    );
    for (const e of entries)
      expect(e.balanceAfter.sub(e.balanceBefore).abs().toFixed(2)).toBe(
        '425.00'
      );
  });

  it('returns the same transaction for the same key and holds the money once', async () => {
    const u = await user({ money: { AVAILABLE: '1000.00' } });
    const k = key();
    const a = await buy(u.id, '100.00', { idempotencyKey: k });
    const b = await buy(u.id, '100.00', { idempotencyKey: k });
    expect(b.id).toBe(a.id);
    expect((await balances(u.id)).locked).toBe('100.00');
  });

  it('creates one transaction when the same key arrives five times at once', async () => {
    const u = await user({ money: { AVAILABLE: '1000.00' } });
    const k = key();
    const rows = await Promise.all(
      Array.from({ length: 5 }, () =>
        buy(u.id, '100.00', { idempotencyKey: k })
      )
    );
    expect(new Set(rows.map((r) => r.id)).size).toBe(1);
    expect(
      await prisma.transaction.count({
        where: { userId: u.id, category: 'BILLS' },
      })
    ).toBe(1);
    expect((await balances(u.id)).locked).toBe('100.00');
    await expectLedgerIntact();
  });

  it('refuses a key reused for a different amount', async () => {
    const u = await user({ money: { AVAILABLE: '1000.00' } });
    const k = key();
    await buy(u.id, '100.00', { idempotencyKey: k });
    await expect(
      buy(u.id, '200.00', { idempotencyKey: k })
    ).rejects.toMatchObject({ code: 'IDEMPOTENCY_KEY_REUSED' });
  });

  it('cannot be overspent by 20 parallel requests', async () => {
    const u = await user({ money: { AVAILABLE: '100.00' } });
    const results = await Promise.allSettled(
      Array.from({ length: 20 }, () => buy(u.id, '30.00'))
    );
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(3);
    expect(
      results
        .filter((r) => r.status === 'rejected')
        .every((r) => r.reason.code === 'INSUFFICIENT_FUNDS')
    ).toBe(true);
    expect(await balances(u.id)).toMatchObject({
      available: '10.00',
      locked: '90.00',
    });
    await expectLedgerIntact();
  });

  it('rejects money no caller should send', async () => {
    const u = await user({ money: { AVAILABLE: '100.00' } });
    for (const amount of ['0', '-5', '1.005']) {
      await expect(buy(u.id, amount)).rejects.toMatchObject({
        code: 'INTERNAL_ERROR',
      });
    }
  });
});
