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

const live: EnvSource = {
  ...valid,
  PROVIDERS_MODE: 'live',
  SMTP_HOST: 'smtp.example.com',
  SMTP_PORT: '587',
  SMTP_USER: 'u',
  SMTP_PASS: 'p',
  EMAIL_FROM: 'no-reply@wallecta.com',
  PAYSTACK_SECRET_KEY: 'sk_test_x',
  VTU_SECRET_KEY: 'vtu',
  VTU_WEBHOOK_SECRET: 'vtu-webhook',
  VTU_BASE_URL: 'https://vtu.example.com/api',
  RELOADLY_CLIENT_ID: 'id',
  RELOADLY_CLIENT_SECRET: 'secret',
  FLEEXA_API_KEY: 'fleexa',
  TIQWA_API_KEY: 'tiqwa',
  KYC_PROVIDER: 'prembly',
  PREMBLY_API_KEY: 'k',
  PREMBLY_APP_ID: 'a',
  KYC_STORAGE_DIR: '/var/lib/wallecta/kyc',
  KYC_STORAGE_KEY: key('c'),
};

const problemsOf = (source: EnvSource): string[] => {
  const result = parseEnv(source);
  if (result.ok) throw new Error('expected the environment to be rejected');
  return result.problems.map((p) => p.split(':')[0] ?? '');
};

describe('VTU settings', () => {
  it('are optional in fake mode', () => {
    expect(parseEnv(valid).ok).toBe(true);
  });

  it('are both required in live mode, besides the secret key', () => {
    expect(parseEnv(live).ok).toBe(true);
    expect(problemsOf({ ...live, VTU_WEBHOOK_SECRET: undefined })).toEqual([
      'VTU_WEBHOOK_SECRET',
    ]);
    expect(problemsOf({ ...live, VTU_BASE_URL: undefined })).toEqual([
      'VTU_BASE_URL',
    ]);
  });

  it('treat blank values (the .env.example template) as not set', () => {
    expect(
      problemsOf({ ...live, VTU_WEBHOOK_SECRET: '', VTU_BASE_URL: '' })
    ).toEqual(['VTU_WEBHOOK_SECRET', 'VTU_BASE_URL']);
  });

  it('need the base URL to be an http(s) URL', () => {
    for (const bad of [
      'vtu.example.com',
      'ftp://vtu.example.com',
      'not a url',
    ]) {
      expect(problemsOf({ ...valid, VTU_BASE_URL: bad }), bad).toEqual([
        'VTU_BASE_URL',
      ]);
    }
    const ok = parseEnv({
      ...valid,
      VTU_BASE_URL: 'https://vtu.example.com/api',
    });
    expect(ok.ok && ok.env.VTU_BASE_URL).toBe('https://vtu.example.com/api');
  });

  it('keep the webhook secret out of the way of the other required keys', () => {
    expect(problemsOf({ ...valid, PROVIDERS_MODE: 'live' })).toEqual(
      expect.arrayContaining(['VTU_WEBHOOK_SECRET', 'VTU_BASE_URL'])
    );
  });
});
