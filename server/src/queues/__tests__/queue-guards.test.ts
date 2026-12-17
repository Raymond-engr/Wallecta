import { describe, expect, it } from 'vitest';
import { JOBS, QUEUES } from '..';
import { assertSafePayload } from '../queue';

describe('queue constants', () => {
  it('match CONTRACTS section 10', () => {
    expect(QUEUES).toEqual({
      webhooks: 'webhooks',
      settlement: 'settlement',
      notifications: 'notifications',
      maintenance: 'maintenance',
    });
    expect(JOBS.maintenance).toEqual({
      resetReviewSandbox: 'reset-review-sandbox',
      cleanup: 'cleanup',
    });
    expect(JOBS.settlement.sweep).toBe('sweep');
  });
});

describe('assertSafePayload', () => {
  it('accepts ids and plain values', () => {
    expect(() =>
      assertSafePayload({
        transactionId: 'a',
        data: { reference: 'WLT-1', amount: 5 },
      })
    ).not.toThrow();
  });

  it.each([
    { password: 'x' },
    { pin: '1234' },
    { otp: '123456' },
    { accessToken: 'x' },
    { data: { cvv: '123' } },
    { list: [{ nin: '1' }] },
  ])('refuses %j', (payload) => {
    expect(() => assertSafePayload(payload)).toThrow(/ids only/);
  });
});
