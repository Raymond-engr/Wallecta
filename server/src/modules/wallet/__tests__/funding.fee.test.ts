import { describe, expect, it } from 'vitest';
import { Prisma } from '../../../generated/prisma/client';
import { fundingFee } from '../wallet.funding.fees';
import { getFundingFeeRule } from '../wallet.settings';

const D = (value: string) => new Prisma.Decimal(value);

describe('fundingFee', () => {
  const dedicatedFee = D('50.00');
  const fee = async (amount: string, channel: string) =>
    fundingFee({
      amount: D(amount),
      channel,
      rule: await getFundingFeeRule(),
      dedicatedFee,
    }).toFixed(2);

  it('is 1.5% capped at NGN 2,000 over a normal channel, and flat NGN 50 over a dedicated account', async () => {
    expect(await fee('10000.00', 'card')).toBe('150.00');
    expect(await fee('10000.00', 'bank_transfer')).toBe('150.00');
    expect(await fee('500000.00', 'card')).toBe('2000.00');
    expect(await fee('500000.00', 'dedicated_nuban')).toBe('50.00');
  });

  it('rounds up to the kobo, never below what was charged', async () => {
    expect(await fee('333.33', 'card')).toBe('5.00'); // 4.99995
    expect(await fee('1000.01', 'card')).toBe('15.01'); // 15.00015
  });

  it('adds a flat part only at or above the waiver amount when the rule has one', () => {
    const rule = {
      rate: D('0.015'),
      flatNgn: D('100'),
      flatWaivedBelowNgn: D('2500'),
      capNgn: D('2000'),
    };
    const f = (a: string) =>
      fundingFee({ amount: D(a), channel: 'card', rule, dedicatedFee }).toFixed(
        2
      );
    expect(f('2000.00')).toBe('30.00');
    expect(f('2500.00')).toBe('137.50');
  });
});
