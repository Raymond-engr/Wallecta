import { beforeEach, describe, expect, it, vi } from 'vitest';

const { env, queryRaw, executeRaw } = vi.hoisted(() => ({
  env: { NODE_ENV: 'test', DATABASE_URL: '' },
  queryRaw: vi.fn(),
  executeRaw: vi.fn(),
}));
vi.mock('../../src/config/env', () => ({ env }));
vi.mock('../../src/config/prisma', () => ({
  prisma: { $queryRaw: queryRaw, $executeRaw: executeRaw },
}));
vi.mock('../../src/config/redis', () => ({ redis: {} }));

import { truncateAll } from '../helpers/factories';

beforeEach(() => {
  env.NODE_ENV = 'test';
  env.DATABASE_URL = 'postgresql://u:p@localhost:5432/wallecta_test';
  queryRaw.mockReset().mockResolvedValue([{ tablename: 'users' }]);
  executeRaw.mockReset().mockResolvedValue(0);
});

describe('truncateAll guard', () => {
  it('runs against a test database under NODE_ENV=test', async () => {
    await truncateAll();
    expect(executeRaw).toHaveBeenCalledTimes(1);
  });

  it('refuses a database whose name does not contain "test"', async () => {
    for (const name of ['wallecta', 'wallecta_dev', 'postgres', 'production']) {
      env.DATABASE_URL = `postgresql://u:p@localhost:5432/${name}`;
      await expect(truncateAll()).rejects.toThrow(/only a test database/);
    }
    expect(queryRaw).not.toHaveBeenCalled();
    expect(executeRaw).not.toHaveBeenCalled();
  });

  it('refuses outside NODE_ENV=test even for a database called test', async () => {
    for (const mode of ['development', 'production']) {
      env.NODE_ENV = mode;
      await expect(truncateAll()).rejects.toThrow(/only a test database/);
    }
    expect(executeRaw).not.toHaveBeenCalled();
  });

  it('quotes every table name it finds', async () => {
    queryRaw.mockResolvedValue([
      { tablename: 'users' },
      { tablename: 'we"ird' },
    ]);
    await truncateAll();
    const sql = executeRaw.mock.calls[0]![0] as { sql: string };
    expect(sql.sql).toContain('"users", "we""ird"');
    expect(sql.sql).toContain('RESTART IDENTITY CASCADE');
  });
});
