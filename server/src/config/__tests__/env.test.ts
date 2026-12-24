import { afterEach, describe, expect, it, vi } from 'vitest';
import { formatProblems, parseEnv, type EnvSource } from '../env.schema';

const key = (seed: string) => Buffer.alloc(32, seed).toString('base64');

const valid: EnvSource = {
  NODE_ENV: 'development',
  API_URL: 'http://localhost:5000',
  WEB_MAIN_ORIGIN: 'http://localhost:3000',
  CORS_ORIGINS: 'http://localhost:3000,http://localhost:3001',
  DATABASE_URL: 'postgresql://u:p@localhost:5432/db',
  REDIS_URL: 'redis://localhost:6379',
  JWT_ACCESS_SECRET: 'x'.repeat(40),
  ENCRYPTION_KEY: key('a'),
  BLIND_INDEX_KEY: key('b'),
  PROVIDERS_MODE: 'fake',
};

const liveBase: EnvSource = {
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

function problemsOf(source: EnvSource): string[] {
  const result = parseEnv(source);
  if (result.ok) throw new Error('expected the environment to be rejected');
  return result.problems;
}
const names = (problems: string[]) => problems.map((p) => p.split(':')[0]);

describe('parseEnv', () => {
  it('accepts a minimal valid environment and applies the defaults', () => {
    const result = parseEnv(valid);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.env.PORT).toBe(5000);
    expect(result.env.LOG_LEVEL).toBe('info');
    expect(result.env.ACCESS_TOKEN_TTL_SECONDS).toBe(900);
    expect(result.env.REFRESH_TOKEN_TTL_DAYS).toBe(30);
    expect(result.env.REFRESH_GRACE_SECONDS).toBe(30);
    expect(result.env.PAYSTACK_BASE_URL).toBe('https://api.paystack.co');
    expect(result.env.FEATURE_CRYPTO_RAMP).toBe(false);
    expect(result.env.CORS_ORIGINS).toEqual([
      'http://localhost:3000',
      'http://localhost:3001',
    ]);
  });

  it('treats a blank value as not set', () => {
    const result = parseEnv({ ...valid, COOKIE_DOMAIN: '', PORT: '  ' });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.env.COOKIE_DOMAIN).toBeUndefined();
      expect(result.env.PORT).toBe(5000);
    }
  });

  it('reports every problem at once', () => {
    const problems = problemsOf({
      ...valid,
      API_URL: undefined,
      JWT_ACCESS_SECRET: 'short',
      ENCRYPTION_KEY: 'nope',
      PORT: 'abc',
      FEATURE_VIRTUAL_CARDS: 'maybe',
    });
    expect(names(problems)).toEqual(
      expect.arrayContaining([
        'API_URL',
        'JWT_ACCESS_SECRET',
        'ENCRYPTION_KEY',
        'PORT',
        'FEATURE_VIRTUAL_CARDS',
      ])
    );
    expect(problems.find((p) => p.startsWith('API_URL'))).toContain('required');
  });

  it('never puts a value in the report', () => {
    const secret = 'super-secret-but-too-short';
    const text = formatProblems(
      problemsOf({
        ...valid,
        JWT_ACCESS_SECRET: secret,
        DATABASE_URL: 'mysql://user:hunter2@host/db',
        ENCRYPTION_KEY: 'hunter2hunter2',
      })
    );
    expect(text).not.toContain(secret);
    expect(text).not.toContain('hunter2');
  });

  it('requires a key that decodes to 32 bytes, and two different keys', () => {
    expect(
      names(
        problemsOf({
          ...valid,
          ENCRYPTION_KEY: Buffer.alloc(16).toString('base64'),
        })
      )
    ).toContain('ENCRYPTION_KEY');
    expect(
      problemsOf({ ...valid, BLIND_INDEX_KEY: valid['ENCRYPTION_KEY'] })
    ).toEqual(['BLIND_INDEX_KEY: must differ from ENCRYPTION_KEY']);
  });

  it('rejects an origin with a path or trailing slash', () => {
    expect(
      names(problemsOf({ ...valid, WEB_MAIN_ORIGIN: 'https://wallecta.com/' }))
    ).toEqual(['WEB_MAIN_ORIGIN']);
    const [problem] = problemsOf({
      ...valid,
      CORS_ORIGINS: 'https://a.com,https://b.com/x',
    });
    expect(problem).toContain('entry 2');
  });

  it('refuses fake providers in production', () => {
    const problems = problemsOf({ ...valid, NODE_ENV: 'production' });
    expect(problems).toEqual([expect.stringContaining('PROVIDERS_MODE')]);
  });

  it('refuses a missing PROVIDERS_MODE', () => {
    expect(problemsOf({ ...valid, PROVIDERS_MODE: undefined })).toEqual([
      'PROVIDERS_MODE: is required',
    ]);
  });

  describe('live mode', () => {
    it('accepts a complete live environment', () => {
      expect(parseEnv(liveBase).ok).toBe(true);
    });

    it('requires vendor credentials, email and a KYC provider', () => {
      const problems = names(problemsOf({ ...valid, PROVIDERS_MODE: 'live' }));
      expect(problems).toEqual(
        expect.arrayContaining([
          'SMTP_HOST',
          'PAYSTACK_SECRET_KEY',
          'VTU_SECRET_KEY',
          'VTU_WEBHOOK_SECRET',
          'VTU_BASE_URL',
          'FLEEXA_API_KEY',
          'TIQWA_API_KEY',
          'KYC_PROVIDER',
          'KYC_STORAGE_DIR',
          'KYC_STORAGE_KEY',
        ])
      );
      expect(problems).not.toContain('MAPLERAD_SECRET_KEY');
      expect(problems).not.toContain('YELLOWCARD_API_KEY');
    });

    it('requires only the chosen KYC provider credentials', () => {
      const dojah = {
        ...liveBase,
        KYC_PROVIDER: 'dojah',
        PREMBLY_API_KEY: undefined,
        PREMBLY_APP_ID: undefined,
      };
      expect(names(problemsOf(dojah))).toEqual([
        'DOJAH_APP_ID',
        'DOJAH_SECRET_KEY',
      ]);
    });

    it('requires Maplerad only with the cards flag, Yellow Card only with the crypto flag', () => {
      expect(
        names(problemsOf({ ...liveBase, FEATURE_VIRTUAL_CARDS: 'true' }))
      ).toEqual(['MAPLERAD_SECRET_KEY', 'MAPLERAD_WEBHOOK_SECRET']);
      expect(
        names(problemsOf({ ...liveBase, FEATURE_CRYPTO_RAMP: 'true' }))
      ).toEqual(['YELLOWCARD_API_KEY', 'YELLOWCARD_SECRET_KEY']);
    });
  });

  it('does not require vendor credentials with fake providers', () => {
    expect(
      parseEnv({
        ...valid,
        FEATURE_VIRTUAL_CARDS: 'true',
        FEATURE_CRYPTO_RAMP: 'true',
      }).ok
    ).toBe(true);
  });

  it('wants both Telegram variables or neither', () => {
    expect(names(problemsOf({ ...valid, TELEGRAM_BOT_TOKEN: 't' }))).toEqual([
      'TELEGRAM_CHAT_ID',
    ]);
  });

  describe('NODE_ENV=test', () => {
    const test: EnvSource = {
      ...valid,
      NODE_ENV: 'test',
      DATABASE_URL: undefined,
      REDIS_URL: undefined,
      TEST_DATABASE_URL: 'postgresql://u:p@localhost:5432/db_test',
      TEST_REDIS_URL: 'redis://localhost:6379/1',
    };

    it('uses the TEST_* database and Redis, even when the normal ones are set', () => {
      const result = parseEnv({
        ...test,
        DATABASE_URL: valid['DATABASE_URL'],
        REDIS_URL: valid['REDIS_URL'],
      });
      expect(result.ok && result.env.DATABASE_URL).toBe(
        'postgresql://u:p@localhost:5432/db_test'
      );
      expect(result.ok && result.env.REDIS_URL).toBe(
        'redis://localhost:6379/1'
      );
    });

    it('requires the TEST_* pair and does not need the normal pair', () => {
      expect(parseEnv(test).ok).toBe(true);
      expect(
        names(
          problemsOf({
            ...test,
            TEST_DATABASE_URL: undefined,
            TEST_REDIS_URL: undefined,
          })
        )
      ).toEqual(['TEST_DATABASE_URL', 'TEST_REDIS_URL']);
    });
  });

  it('outside tests requires DATABASE_URL and REDIS_URL, not the TEST_* pair', () => {
    expect(
      names(
        problemsOf({ ...valid, DATABASE_URL: undefined, REDIS_URL: undefined })
      )
    ).toEqual(['DATABASE_URL', 'REDIS_URL']);
  });

  it('checks the seed values when they are present', () => {
    expect(
      names(
        problemsOf({
          ...valid,
          SEED_REVIEWER_PIN: '12345',
          SEED_ADMIN_EMAIL: 'not-an-email',
        })
      )
    ).toEqual(
      expect.arrayContaining(['SEED_REVIEWER_PIN', 'SEED_ADMIN_EMAIL'])
    );
  });

  it('takes a reviewer PIN of exactly 4 digits and refuses the old 6-digit length', () => {
    const ok = parseEnv({ ...valid, SEED_REVIEWER_PIN: '0482' });
    expect(ok.ok).toBe(true);
    for (const bad of ['048', '04829', '048291'])
      expect(names(problemsOf({ ...valid, SEED_REVIEWER_PIN: bad }))).toContain(
        'SEED_REVIEWER_PIN'
      );
  });
});

describe('importing src/config/env', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    vi.resetModules();
  });

  it('exits with a clear message and no values when the configuration is invalid', async () => {
    for (const [name, value] of Object.entries(valid)) vi.stubEnv(name, value);
    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv('JWT_ACCESS_SECRET', 'leaky-value');
    vi.stubEnv('API_URL', '');
    const written: string[] = [];
    vi.spyOn(process.stderr, 'write').mockImplementation((chunk) => {
      written.push(String(chunk));
      return true;
    });
    const exit = vi.spyOn(process, 'exit').mockImplementation(() => {
      throw new Error('exit');
    });

    await expect(import('../env.js')).rejects.toThrow('exit');
    expect(exit).toHaveBeenCalledWith(1);
    const output = written.join('');
    expect(output).toContain('API_URL: is required');
    expect(output).toContain('JWT_ACCESS_SECRET');
    expect(output).not.toContain('leaky-value');
  });
});
