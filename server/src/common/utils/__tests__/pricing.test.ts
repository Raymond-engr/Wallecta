import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Prisma } from '../../../generated/prisma/client';
import { isAppError } from '../../errors';

const { findUnique, logError } = vi.hoisted(() => ({
  findUnique: vi.fn(),
  logError: vi.fn(),
}));
vi.mock('../../../config/prisma', () => ({
  prisma: { systemSetting: { findUnique } },
}));
vi.mock('../../../config/logger', () => ({
  logger: { error: logError, warn: vi.fn(), info: vi.fn() },
}));

import {
  applyMarkup,
  clearPricingCache,
  getFxRate,
  getMarkup,
} from '../pricing';

const NOW = new Date('2026-12-15T10:00:00.000Z');
const D = (value: string) => new Prisma.Decimal(value);

const settings = new Map<string, unknown>();
beforeEach(() => {
  vi.useFakeTimers({ now: NOW });
  settings.clear();
  settings.set('pricing.fx.USD_NGN', {
    rate: '1500.00',
    spreadPercent: '2.00',
  });
  settings.set('pricing.markups.esim', {
    type: 'PERCENT',
    value: '15',
    cap: '5000.00',
  });
  findUnique
    .mockReset()
    .mockImplementation(({ where }: { where: { key: string } }) =>
      Promise.resolve(
        settings.has(where.key)
          ? { key: where.key, value: settings.get(where.key) }
          : null
      )
    );
  logError.mockReset();
  clearPricingCache();
});
afterEach(() => {
  vi.useRealTimers();
});

const rejection = async (call: Promise<unknown>) => {
  try {
    await call;
  } catch (error) {
    return error;
  }
  return undefined;
};

describe('getFxRate', () => {
  it('returns the rate with the spread added, as a Decimal', async () => {
    const { value } = await getFxRate('USD_NGN');
    expect(value).toBeInstanceOf(Prisma.Decimal);
    expect(value.toFixed(2)).toBe('1530.00'); // 1500 x 1.02
  });

  it('rounds half up to 2 decimals', async () => {
    settings.set('pricing.fx.USD_NGN', {
      rate: '1500.55',
      spreadPercent: '1.5',
    });
    expect((await getFxRate('USD_NGN')).value.toFixed(2)).toBe('1523.06'); // 1523.0582 -> 1523.06
    settings.set('pricing.fx.USD_NGN', { rate: '100.25', spreadPercent: '2' });
    clearPricingCache();
    expect((await getFxRate('USD_NGN')).value.toFixed(2)).toBe('102.26'); // 102.255 -> 102.26
  });

  it('puts the rate, spread, effective rate and read time in the snapshot', async () => {
    const { snapshot } = await getFxRate('USD_NGN');
    expect(snapshot).toEqual({
      pair: 'USD_NGN',
      rate: '1500',
      spreadPercent: '2',
      effectiveRate: '1530.00',
      readAt: '2026-12-15T10:00:00.000Z',
    });
    // Plain JSON: it can be stored as pricingSnapshot as it is.
    expect(JSON.parse(JSON.stringify(snapshot))).toEqual(snapshot);
  });

  it('reads the key of each pair', async () => {
    settings.set('pricing.fx.GBP_NGN', { rate: '1900', spreadPercent: '0' });
    settings.set('pricing.fx.EUR_NGN', { rate: '1650', spreadPercent: '3' });
    expect((await getFxRate('GBP_NGN')).value.toFixed(2)).toBe('1900.00');
    expect((await getFxRate('EUR_NGN')).value.toFixed(2)).toBe('1699.50');
  });
});

describe('getMarkup', () => {
  it('returns the setting value and a snapshot with type, value, cap and read time', async () => {
    const { value, snapshot } = await getMarkup('esim');
    expect(value.toFixed()).toBe('15');
    expect(snapshot).toEqual({
      category: 'esim',
      type: 'PERCENT',
      value: '15',
      cap: '5000',
      readAt: '2026-12-15T10:00:00.000Z',
    });
  });

  it('gives a null cap when there is none', async () => {
    settings.set('pricing.markups.esim', { type: 'FLAT', value: '300.00' });
    expect((await getMarkup('esim')).snapshot.cap).toBeNull();
  });

  it('refuses a category that cannot be a key part', async () => {
    for (const bad of ['', 'Esim', 'a.b', 'a b', '1esim']) {
      expect(isAppError(await rejection(getMarkup(bad)))).toBe(true);
    }
    expect(findUnique).not.toHaveBeenCalled();
  });
});

describe('applyMarkup', () => {
  const snap = (
    type: 'FLAT' | 'PERCENT',
    value: string,
    cap: string | null
  ) => ({
    type,
    value,
    cap,
  });

  it('FLAT is the value, whatever the base', () => {
    expect(
      applyMarkup(D('9999.99'), snap('FLAT', '300', null)).toFixed(2)
    ).toBe('300.00');
  });

  it('PERCENT is a share of the base, rounded half up', () => {
    expect(
      applyMarkup(D('10000'), snap('PERCENT', '15', null)).toFixed(2)
    ).toBe('1500.00');
    expect(
      applyMarkup(D('33.33'), snap('PERCENT', '15', null)).toFixed(2)
    ).toBe(
      '5.00' // 4.9995
    );
  });

  it('never goes above the cap', () => {
    expect(
      applyMarkup(D('100000'), snap('PERCENT', '15', '5000.00')).toFixed(2)
    ).toBe('5000.00');
    expect(
      applyMarkup(D('1000'), snap('PERCENT', '15', '5000.00')).toFixed(2)
    ).toBe('150.00');
  });

  it('works from the snapshot that getMarkup returns', async () => {
    const { snapshot } = await getMarkup('esim');
    expect(applyMarkup(D('20000'), snapshot).toFixed(2)).toBe('3000.00');
    expect(applyMarkup(D('90000'), snapshot).toFixed(2)).toBe('5000.00');
  });
});

describe('cache', () => {
  it('reads each setting once for 60 seconds, and keeps the original read time', async () => {
    const first = await getFxRate('USD_NGN');
    settings.set('pricing.fx.USD_NGN', { rate: '1600', spreadPercent: '2' });
    vi.setSystemTime(new Date(NOW.getTime() + 59_000));
    const second = await getFxRate('USD_NGN');
    expect(findUnique).toHaveBeenCalledTimes(1);
    expect(second.value.toFixed(2)).toBe('1530.00');
    expect(second.snapshot.readAt).toBe(first.snapshot.readAt);
  });

  it('reads again after 60 seconds and picks up the edit', async () => {
    await getFxRate('USD_NGN');
    settings.set('pricing.fx.USD_NGN', { rate: '1600', spreadPercent: '2' });
    vi.setSystemTime(new Date(NOW.getTime() + 60_001));
    const later = await getFxRate('USD_NGN');
    expect(findUnique).toHaveBeenCalledTimes(2);
    expect(later.value.toFixed(2)).toBe('1632.00');
    expect(later.snapshot.readAt).toBe('2026-12-15T10:01:00.001Z');
  });

  it('caches each key separately', async () => {
    await getFxRate('USD_NGN');
    await getMarkup('esim');
    await getFxRate('USD_NGN');
    await getMarkup('esim');
    expect(findUnique).toHaveBeenCalledTimes(2);
  });

  it('does not cache a failure: fixing the setting works at once', async () => {
    settings.delete('pricing.fx.USD_NGN');
    expect(isAppError(await rejection(getFxRate('USD_NGN')))).toBe(true);
    settings.set('pricing.fx.USD_NGN', { rate: '1500', spreadPercent: '0' });
    expect((await getFxRate('USD_NGN')).value.toFixed(2)).toBe('1500.00');
  });
});

describe('a bad setting is rejected', () => {
  const bad: [string, unknown][] = [
    [
      'JSON numbers instead of decimal strings',
      { rate: 1500, spreadPercent: 2 },
    ],
    ['a zero rate', { rate: '0', spreadPercent: '2' }],
    ['a negative rate', { rate: '-5', spreadPercent: '2' }],
    ['a spread above 100', { rate: '1500', spreadPercent: '101' }],
    ['a rate that is not a number', { rate: 'abc', spreadPercent: '2' }],
    ['a missing spread', { rate: '1500' }],
    ['no object at all', 'oops'],
  ];

  it.each(bad)('fx: %s', async (_name, value) => {
    settings.set('pricing.fx.USD_NGN', value);
    const error = await rejection(getFxRate('USD_NGN'));
    expect(isAppError(error) && error.code).toBe('INTERNAL_ERROR');
  });

  it.each<[string, unknown]>([
    ['an unknown type', { type: 'RATE', value: '5' }],
    ['a negative value', { type: 'FLAT', value: '-5' }],
    ['a cap that is not a number', { type: 'PERCENT', value: '5', cap: 'x' }],
    ['a missing value', { type: 'FLAT' }],
  ])('markup: %s', async (_name, value) => {
    settings.set('pricing.markups.esim', value);
    const error = await rejection(getMarkup('esim'));
    expect(isAppError(error) && error.code).toBe('INTERNAL_ERROR');
  });

  it('is rejected when the setting is missing', async () => {
    settings.delete('pricing.markups.esim');
    const error = await rejection(getMarkup('esim'));
    expect(isAppError(error) && error.code).toBe('INTERNAL_ERROR');
  });

  it('tells the caller nothing, and logs the key and the rule but not the value', async () => {
    settings.set('pricing.fx.USD_NGN', {
      rate: 'secret-looking-value',
      spreadPercent: '2',
    });
    const error = (await rejection(getFxRate('USD_NGN'))) as Error;
    expect(error.message).toBe('Pricing is temporarily unavailable');
    expect(error.message).not.toContain('pricing.fx');
    const [, meta] = logError.mock.calls[0] as [
      string,
      { key: string; problem: string },
    ];
    expect(meta.key).toBe('pricing.fx.USD_NGN');
    expect(meta.problem).toContain('rate');
    expect(JSON.stringify(logError.mock.calls)).not.toContain(
      'secret-looking-value'
    );
  });
});
