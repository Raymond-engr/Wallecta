import { beforeEach, describe, expect, it, vi } from 'vitest';

const { env } = vi.hoisted(() => {
  const env: Record<string, string | undefined> = {
    PROVIDERS_MODE: 'fake',
    NODE_ENV: 'test',
    LOG_LEVEL: 'error',
  };
  return { env };
});
vi.mock('../../config/env', () => ({ env }));

import {
  fakeBills,
  fakeEmail,
  fakePayments,
  getBillsProvider,
  getEmailProvider,
  getPaymentsProvider,
} from '..';
import { resolveProvider } from '../factory';

beforeEach(() => {
  env.PROVIDERS_MODE = 'fake';
});

describe('provider factories', () => {
  it('give the fake adapter in fake mode', () => {
    expect(getBillsProvider()).toBe(fakeBills);
    expect(getPaymentsProvider()).toBe(fakePayments);
    expect(getEmailProvider()).toBe(fakeEmail);
  });

  it('say plainly that a live adapter is not built or not configured, instead of falling back to the fake', () => {
    env.PROVIDERS_MODE = 'live';
    expect(() => getBillsProvider()).toThrow(
      /live bills adapter has not been built/
    );
    // The payments adapter exists; it refuses to start without its key.
    expect(() => getPaymentsProvider({ sandbox: false })).toThrow(
      /PAYSTACK_SECRET_KEY/
    );
  });

  it('always gives a review sandbox account the fake adapter, even in live mode', () => {
    env.PROVIDERS_MODE = 'live';
    expect(getBillsProvider({ sandbox: true })).toBe(fakeBills);
    expect(getPaymentsProvider({ sandbox: true })).toBe(fakePayments);
    expect(getEmailProvider({ sandbox: true })).toBe(fakeEmail);
  });

  it('the live email adapter refuses to start without SMTP settings', () => {
    env.PROVIDERS_MODE = 'live';
    expect(() => getEmailProvider()).toThrow(/SMTP_HOST/);
  });

  it('builds a live adapter once', () => {
    env.PROVIDERS_MODE = 'live';
    const build = vi.fn(() => ({ id: 'live' }));
    const first = resolveProvider('once-test', { id: 'fake' }, build);
    const second = resolveProvider('once-test', { id: 'fake' }, build);
    expect(first).toBe(second);
    expect(build).toHaveBeenCalledTimes(1);
  });
});
