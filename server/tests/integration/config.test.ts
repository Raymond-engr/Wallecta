import request from 'supertest';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { clearSettingsCache } from '../../src/common/utils/settings';
import { createApp } from '../../src/app';
import { disconnectPrisma, prisma } from '../../src/config/prisma';
import { disconnectRedis } from '../../src/config/redis';
import { describeIntegration } from '../helpers/infra';

const KEYS = ['kyc.dailyLimitsNgn', 'bills.minAirtimeNgn'];
let before: { key: string; value: unknown }[] = [];

beforeAll(async () => {
  before = await prisma.systemSetting.findMany({
    where: { key: { in: KEYS } },
  });
});

afterAll(async () => {
  await prisma.systemSetting.deleteMany({ where: { key: { in: KEYS } } });
  for (const row of before) {
    await prisma.systemSetting.create({
      data: { key: row.key, value: row.value as never },
    });
  }
  clearSettingsCache();
  await disconnectPrisma();
  await disconnectRedis();
});

describeIntegration('GET /api/v1/config', () => {
  const app = createApp();

  it('is public and cacheable for a minute, even though the API default is no-store', async () => {
    const res = await request(app).get('/api/v1/config');
    expect(res.status).toBe(200);
    expect(res.headers['cache-control']).toBe('public, max-age=60');
    expect(res.body.success).toBe(true);
    expect(Object.keys(res.body.data.features).sort()).toEqual([
      'autoBankPayouts',
      'cryptoRamp',
      'dedicatedVirtualAccounts',
      'virtualCards',
    ]);
  });

  it('reads the limits from SystemSetting', async () => {
    await prisma.systemSetting.deleteMany({ where: { key: { in: KEYS } } });
    await prisma.systemSetting.createMany({
      data: [
        {
          key: 'kyc.dailyLimitsNgn',
          value: { '0': '65000.00', '1': '900000.00' },
        },
        { key: 'bills.minAirtimeNgn', value: '100.00' },
      ],
    });
    clearSettingsCache();
    const res = await request(app).get('/api/v1/config');
    expect(res.body.data.limits).toEqual({
      tier0DailyNgn: '65000.00',
      minAirtimeNgn: '100.00',
    });
  });

  it('other API routes still send no-store', async () => {
    const res = await request(app).get('/api/v1/users/me');
    expect(res.headers['cache-control']).toBe('no-store');
  });
});
