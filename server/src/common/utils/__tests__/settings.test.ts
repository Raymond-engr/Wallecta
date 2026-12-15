import { beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

const { findUnique } = vi.hoisted(() => ({ findUnique: vi.fn() }));
vi.mock('../../../config/prisma', () => ({
  prisma: { systemSetting: { findUnique } },
}));

import { clearSettingsCache, getSetting } from '../settings';

beforeEach(() => {
  findUnique.mockReset();
  clearSettingsCache();
});

describe('getSetting', () => {
  it('returns the stored value when it matches the schema', async () => {
    findUnique.mockResolvedValue({ key: 'autoPayoutLimitNgn', value: 250000 });
    expect(await getSetting('autoPayoutLimitNgn', z.number(), 200000)).toBe(
      250000
    );
  });

  it('returns the fallback when the row is missing or malformed', async () => {
    findUnique.mockResolvedValueOnce(null);
    expect(await getSetting('a', z.number(), 1)).toBe(1);
    findUnique.mockResolvedValueOnce({ key: 'b', value: 'oops' });
    expect(await getSetting('b', z.number(), 2)).toBe(2);
  });

  it('caches for a short time', async () => {
    findUnique.mockResolvedValue({ key: 'c', value: 5 });
    await getSetting('c', z.number(), 0);
    await getSetting('c', z.number(), 0);
    expect(findUnique).toHaveBeenCalledTimes(1);
  });
});
