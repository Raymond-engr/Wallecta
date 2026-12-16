import express from 'express';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { findUnique, flags } = vi.hoisted(() => ({
  findUnique: vi.fn(),
  flags: {
    dedicatedVirtualAccounts: false,
    autoBankPayouts: false,
    virtualCards: false,
    cryptoRamp: false,
  },
}));
vi.mock('../../../config/prisma', () => ({
  prisma: { systemSetting: { findUnique } },
}));
vi.mock('../../../config/logger', () => ({
  logger: { error: vi.fn(), warn: vi.fn(), info: vi.fn() },
}));
vi.mock('../../../config/features', () => ({ features: flags }));

import { clearSettingsCache } from '../../../common/utils/settings';
import { configRouter } from '../config.routes';

const app = express();
app.use('/config', configRouter);

const settings = new Map<string, unknown>();
beforeEach(() => {
  settings.clear();
  clearSettingsCache();
  Object.assign(flags, {
    dedicatedVirtualAccounts: false,
    autoBankPayouts: false,
    virtualCards: false,
    cryptoRamp: false,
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
});

describe('GET /config', () => {
  it('answers without any sign-in, with the flags and the limits', async () => {
    settings.set('kyc.dailyLimitsNgn', {
      '0': '50000.00',
      '1': '500000.00',
    });
    settings.set('bills.minAirtimeNgn', '100.00');
    const res = await request(app).get('/config');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      success: true,
      message: 'Platform configuration',
      data: {
        features: {
          dedicatedVirtualAccounts: false,
          autoBankPayouts: false,
          virtualCards: false,
          cryptoRamp: false,
        },
        limits: { tier0DailyNgn: '50000.00', minAirtimeNgn: '100.00' },
      },
    });
  });

  it('can be cached by anyone for 60 seconds', async () => {
    const res = await request(app).get('/config');
    expect(res.headers['cache-control']).toBe('public, max-age=60');
  });

  it('supports conditional requests, so a revalidation costs no body', async () => {
    const first = await request(app).get('/config');
    expect(first.headers['etag']).toBeTruthy();
    const again = await request(app)
      .get('/config')
      .set('If-None-Match', first.headers['etag'] as string);
    expect(again.status).toBe(304);
  });

  it('reflects each of the four flags on its own', async () => {
    for (const name of Object.keys(flags) as (keyof typeof flags)[]) {
      Object.assign(flags, {
        dedicatedVirtualAccounts: false,
        autoBankPayouts: false,
        virtualCards: false,
        cryptoRamp: false,
        [name]: true,
      });
      const res = await request(app).get('/config');
      const on = Object.entries(res.body.data.features)
        .filter(([, value]) => value === true)
        .map(([key]) => key);
      expect(on).toEqual([name]);
    }
  });

  it('formats limits as money strings with 2 decimals', async () => {
    settings.set('kyc.dailyLimitsNgn', { '0': '75000' });
    settings.set('bills.minAirtimeNgn', '50');
    const res = await request(app).get('/config');
    expect(res.body.data.limits).toEqual({
      tier0DailyNgn: '75000.00',
      minAirtimeNgn: '50.00',
    });
  });

  it('uses the documented defaults when the settings are missing', async () => {
    const res = await request(app).get('/config');
    expect(res.body.data.limits).toEqual({
      tier0DailyNgn: '50000.00', // DECISIONS D-11
      minAirtimeNgn: '50.00',
    });
  });

  it('uses the defaults when a setting is malformed, and never fails', async () => {
    settings.set('kyc.dailyLimitsNgn', { '0': 50000 }); // a JSON number, not a decimal string
    settings.set('bills.minAirtimeNgn', 'lots');
    const res = await request(app).get('/config');
    expect(res.status).toBe(200);
    expect(res.body.data.limits).toEqual({
      tier0DailyNgn: '50000.00',
      minAirtimeNgn: '50.00',
    });
  });

  it('gives only Tier 0, not the other tiers', async () => {
    settings.set('kyc.dailyLimitsNgn', {
      '0': '50000.00',
      '1': '500000.00',
      '2': '5000000.00',
    });
    const res = await request(app).get('/config');
    expect(JSON.stringify(res.body)).not.toContain('500000.00');
    expect(Object.keys(res.body.data.limits)).toEqual([
      'tier0DailyNgn',
      'minAirtimeNgn',
    ]);
  });

  it('is the same for a signed-in caller: no user data, whatever the headers say', async () => {
    const anonymous = await request(app).get('/config');
    const signedIn = await request(app)
      .get('/config')
      .set('Authorization', 'Bearer some.user.token')
      .set('Cookie', 'session=abc');
    expect(signedIn.status).toBe(200);
    expect(signedIn.body).toEqual(anonymous.body);
    expect(Object.keys(anonymous.body.data).sort()).toEqual([
      'features',
      'limits',
    ]);
  });
});
