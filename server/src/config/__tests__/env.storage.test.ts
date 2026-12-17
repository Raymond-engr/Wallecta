import { describe, expect, it } from 'vitest';
import { parseEnv, type EnvSource } from '../env.schema';

const key = (seed: string) => Buffer.alloc(32, seed).toString('base64');

const valid: EnvSource = {
  NODE_ENV: 'development',
  API_URL: 'http://localhost:5000',
  WEB_MAIN_ORIGIN: 'http://localhost:3000',
  CORS_ORIGINS: 'http://localhost:3000',
  DATABASE_URL: 'postgresql://u:p@localhost:5432/db',
  REDIS_URL: 'redis://localhost:6379',
  JWT_ACCESS_SECRET: 'x'.repeat(40),
  ENCRYPTION_KEY: key('a'),
  BLIND_INDEX_KEY: key('b'),
  PROVIDERS_MODE: 'fake',
};

function problemsOf(source: EnvSource): string[] {
  const result = parseEnv(source);
  if (result.ok) throw new Error('expected the environment to be rejected');
  return result.problems;
}
const names = (problems: string[]) => problems.map((p) => p.split(':')[0]);

describe('KYC file storage', () => {
  it('is optional in fake mode', () => {
    expect(parseEnv(valid).ok).toBe(true);
  });

  it('accepts an absolute directory and a 32-byte base64 key', () => {
    const result = parseEnv({
      ...valid,
      KYC_STORAGE_DIR: '/var/lib/wallecta/kyc',
      KYC_STORAGE_KEY: key('c'),
    });
    expect(result.ok).toBe(true);
  });

  it('rejects a relative directory', () => {
    expect(
      names(problemsOf({ ...valid, KYC_STORAGE_DIR: 'data/kyc' }))
    ).toEqual(['KYC_STORAGE_DIR']);
  });

  it('rejects a key that is not 32 bytes', () => {
    expect(
      names(
        problemsOf({
          ...valid,
          KYC_STORAGE_KEY: Buffer.alloc(16).toString('base64'),
        })
      )
    ).toEqual(['KYC_STORAGE_KEY']);
  });

  it('rejects a key reused from ENCRYPTION_KEY or BLIND_INDEX_KEY', () => {
    for (const reused of [valid['ENCRYPTION_KEY'], valid['BLIND_INDEX_KEY']]) {
      expect(problemsOf({ ...valid, KYC_STORAGE_KEY: reused })).toEqual([
        'KYC_STORAGE_KEY: must differ from ENCRYPTION_KEY and BLIND_INDEX_KEY',
      ]);
    }
  });

  it('treats blank values (the .env.example template) as not set', () => {
    expect(
      parseEnv({ ...valid, KYC_STORAGE_DIR: '', KYC_STORAGE_KEY: '' }).ok
    ).toBe(true);
  });
});
