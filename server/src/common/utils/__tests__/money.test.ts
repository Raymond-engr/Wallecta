import { describe, expect, it } from 'vitest';
import { Prisma } from '../../../generated/prisma/client';
import { cryptoAmountSchema, moneySchema, toMoneyString } from '../money';

describe('moneySchema', () => {
  it('turns a decimal string into a Decimal without float error', () => {
    const result = moneySchema.parse('1500.10');
    expect(result).toBeInstanceOf(Prisma.Decimal);
    expect(result.toFixed(2)).toBe('1500.10');
    expect(
      moneySchema.parse('0.30').plus(moneySchema.parse('0.60')).toFixed(2)
    ).toBe('0.90');
  });

  it.each(['abc', '1,500.00', '12.345', '-5', '0', '0.00', '', '1e3', ' '])(
    'rejects %j',
    (value) => {
      expect(moneySchema.safeParse(value).success).toBe(false);
    }
  );

  it('rejects a JSON number so floats never enter', () => {
    expect(moneySchema.safeParse(1500.5).success).toBe(false);
  });
});

describe('cryptoAmountSchema', () => {
  it('allows 8 decimals and no more', () => {
    expect(cryptoAmountSchema.parse('0.00012345').toFixed(8)).toBe(
      '0.00012345'
    );
    expect(cryptoAmountSchema.safeParse('0.000123456').success).toBe(false);
  });
});

describe('toMoneyString', () => {
  it('always shows the decimals asked for', () => {
    expect(toMoneyString(new Prisma.Decimal('1500'))).toBe('1500.00');
    expect(toMoneyString('2.5')).toBe('2.50');
    expect(toMoneyString('0.1', 8)).toBe('0.10000000');
  });

  it('rounds half up and never prints negative zero', () => {
    expect(toMoneyString('1.005')).toBe('1.01');
    expect(toMoneyString('-0.001')).toBe('0.00');
  });
});
