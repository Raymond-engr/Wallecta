import path from 'node:path';
import { z } from 'zod';

// Pure parsing of the environment (CONTRACTS section 3). env.ts runs it once at
// boot; it is split out so tests can feed it plain objects.
// Messages name the variable and the rule, never the value: a bad secret must
// not end up in a log.

export type EnvSource = Record<string, string | undefined>;

const isOrigin = (value: string) => {
  try {
    return new URL(value).origin === value;
  } catch {
    return false;
  }
};
const ORIGIN_HINT =
  'must be an origin such as https://wallecta.com (no path, no trailing slash)';

const httpUrl = z.url({ protocol: /^https?$/ });
const origin = httpUrl.refine(isOrigin, ORIGIN_HINT);
const originList = z
  .string()
  .transform((value) =>
    value
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean)
  )
  .pipe(z.array(origin).min(1, 'must list at least one origin'));

const positiveInt = z.coerce.number().int().positive();
const flag = z.stringbool().default(false);
const text = z.string().min(1);

const base64Key32 = z
  .string()
  .refine(
    (value) =>
      /^[A-Za-z0-9+/]+={0,2}$/.test(value) &&
      Buffer.from(value, 'base64').length === 32,
    'must be 32 random bytes as base64 (openssl rand -base64 32)'
  );

const postgresUrl = z
  .string()
  .regex(/^postgres(ql)?:\/\//, 'must be a postgresql:// URL');
const redisUrl = z.string().regex(/^rediss?:\/\//, 'must be a redis:// URL');

const envSchema = z.object({
  // Core
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  PORT: positiveInt.max(65535).default(5000),
  API_URL: httpUrl,
  WEB_MAIN_ORIGIN: origin,
  CORS_ORIGINS: originList,
  COOKIE_DOMAIN: z.string().optional(),
  LOG_LEVEL: z
    .enum(['error', 'warn', 'info', 'http', 'verbose', 'debug', 'silly'])
    .default('info'),

  // Data. DATABASE_URL and REDIS_URL are required outside tests, the TEST_*
  // pair only in tests: see requirements() below.
  DATABASE_URL: postgresUrl.optional(),
  REDIS_URL: redisUrl.optional(),
  TEST_DATABASE_URL: postgresUrl.optional(),
  TEST_REDIS_URL: redisUrl.optional(),

  // Auth
  JWT_ACCESS_SECRET: z.string().min(32),
  ACCESS_TOKEN_TTL_SECONDS: positiveInt.default(900),
  REFRESH_TOKEN_TTL_DAYS: positiveInt.default(30),
  REFRESH_GRACE_SECONDS: positiveInt.default(30),

  // Encryption (AES-256-GCM key and the blind-index HMAC key)
  ENCRYPTION_KEY: base64Key32,
  BLIND_INDEX_KEY: base64Key32,

  // Feature flags
  FEATURE_DEDICATED_VIRTUAL_ACCOUNTS: flag,
  FEATURE_AUTO_BANK_PAYOUTS: flag,
  FEATURE_VIRTUAL_CARDS: flag,
  FEATURE_CRYPTO_RAMP: flag,

  // Providers
  PROVIDERS_MODE: z.enum(['fake', 'live']),

  // The rest is required only in live mode (see requirements()).
  SMTP_HOST: text.optional(),
  SMTP_PORT: positiveInt.max(65535).optional(),
  SMTP_USER: text.optional(),
  SMTP_PASS: text.optional(),
  EMAIL_FROM: text.optional(),

  PAYSTACK_SECRET_KEY: text.optional(),
  PAYSTACK_BASE_URL: httpUrl.default('https://api.paystack.co'),

  KYC_PROVIDER: z.enum(['prembly', 'dojah']).optional(),
  PREMBLY_API_KEY: text.optional(),
  PREMBLY_APP_ID: text.optional(),
  DOJAH_APP_ID: text.optional(),
  DOJAH_SECRET_KEY: text.optional(),

  VTU_SECRET_KEY: text.optional(),
  VTU_WEBHOOK_SECRET: text.optional(),
  VTU_BASE_URL: httpUrl.optional(),
  RELOADLY_CLIENT_ID: text.optional(),
  RELOADLY_CLIENT_SECRET: text.optional(),
  FLEEXA_API_KEY: text.optional(),
  TIQWA_API_KEY: text.optional(),

  // KYC files on disk (DECISIONS D-14). The key is separate from ENCRYPTION_KEY.
  KYC_STORAGE_DIR: z
    .string()
    .refine(
      (value) => path.isAbsolute(value),
      'must be an absolute path such as /var/lib/wallecta/kyc'
    )
    .optional(),
  KYC_STORAGE_KEY: base64Key32.optional(),

  MAPLERAD_SECRET_KEY: text.optional(),
  MAPLERAD_WEBHOOK_SECRET: text.optional(),

  YELLOWCARD_API_KEY: text.optional(),
  YELLOWCARD_SECRET_KEY: text.optional(),

  // Ops (optional)
  TELEGRAM_BOT_TOKEN: text.optional(),
  TELEGRAM_CHAT_ID: text.optional(),
  EXPO_ACCESS_TOKEN: text.optional(),

  // Seed script only (prisma/seed.ts checks that they are present)
  SEED_ADMIN_EMAIL: z.email().optional(),
  SEED_ADMIN_PASSWORD: text.optional(),
  SEED_REVIEWER_EMAIL: z.email().optional(),
  SEED_REVIEWER_PASSWORD: text.optional(),
  SEED_REVIEWER_PIN: z
    .string()
    .regex(/^\d{4}$/, 'must be exactly 4 digits')
    .optional(),
});

type Parsed = z.output<typeof envSchema>;

/** The validated environment. In tests the database and Redis URLs are the TEST_* ones. */
export type Env = Omit<Parsed, 'DATABASE_URL' | 'REDIS_URL'> & {
  DATABASE_URL: string;
  REDIS_URL: string;
};

export type ParseResult =
  { ok: true; env: Env } | { ok: false; problems: string[] };

const EMAIL_VARS = [
  'SMTP_HOST',
  'SMTP_PORT',
  'SMTP_USER',
  'SMTP_PASS',
  'EMAIL_FROM',
];
const LIVE_VARS = [
  ...EMAIL_VARS,
  'PAYSTACK_SECRET_KEY',
  'VTU_SECRET_KEY',
  'VTU_WEBHOOK_SECRET',
  'VTU_BASE_URL',
  'RELOADLY_CLIENT_ID',
  'RELOADLY_CLIENT_SECRET',
  'FLEEXA_API_KEY',
  'TIQWA_API_KEY',
  'KYC_PROVIDER',
  'KYC_STORAGE_DIR',
  'KYC_STORAGE_KEY',
];
const KYC_VARS = {
  prembly: ['PREMBLY_API_KEY', 'PREMBLY_APP_ID'],
  dojah: ['DOJAH_APP_ID', 'DOJAH_SECRET_KEY'],
} as const;

const isOn = (value: string | undefined) =>
  z.stringbool().safeParse(value).data === true;

// Conditional requirements, checked on the raw source so that they are
// reported together with every other problem instead of after them.
function requirements(source: EnvSource): Map<string, string> {
  const problems = new Map<string, string>();
  const need = (names: readonly string[], why: string) => {
    for (const name of names) {
      if (source[name] === undefined) problems.set(name, `is required ${why}`);
    }
  };

  const isTest = source['NODE_ENV'] === 'test';
  const live = source['PROVIDERS_MODE'] === 'live';

  if (isTest) {
    need(['TEST_DATABASE_URL', 'TEST_REDIS_URL'], 'when NODE_ENV=test');
  } else {
    need(['DATABASE_URL', 'REDIS_URL'], 'unless NODE_ENV=test');
  }

  if (
    source['NODE_ENV'] === 'production' &&
    source['PROVIDERS_MODE'] === 'fake'
  ) {
    problems.set(
      'PROVIDERS_MODE',
      "must be 'live' when NODE_ENV=production (fake providers are refused)"
    );
  }

  if (live) {
    need(LIVE_VARS, 'when PROVIDERS_MODE=live');
    const kyc = source['KYC_PROVIDER'];
    if (kyc === 'prembly' || kyc === 'dojah') {
      need(KYC_VARS[kyc], `when KYC_PROVIDER=${kyc}`);
    }
    if (isOn(source['FEATURE_VIRTUAL_CARDS'])) {
      need(
        ['MAPLERAD_SECRET_KEY', 'MAPLERAD_WEBHOOK_SECRET'],
        'when PROVIDERS_MODE=live and FEATURE_VIRTUAL_CARDS is on'
      );
    }
    if (isOn(source['FEATURE_CRYPTO_RAMP'])) {
      need(
        ['YELLOWCARD_API_KEY', 'YELLOWCARD_SECRET_KEY'],
        'when PROVIDERS_MODE=live and FEATURE_CRYPTO_RAMP is on'
      );
    }
  }

  const telegram = ['TELEGRAM_BOT_TOKEN', 'TELEGRAM_CHAT_ID'];
  if (telegram.some((name) => source[name] !== undefined)) {
    need(telegram, 'together (set both or neither)');
  }

  const encryptionKey = source['ENCRYPTION_KEY'];
  if (
    encryptionKey !== undefined &&
    encryptionKey === source['BLIND_INDEX_KEY']
  ) {
    problems.set('BLIND_INDEX_KEY', 'must differ from ENCRYPTION_KEY');
  }
  const storageKey = source['KYC_STORAGE_KEY'];
  if (
    storageKey !== undefined &&
    (storageKey === encryptionKey || storageKey === source['BLIND_INDEX_KEY'])
  ) {
    problems.set(
      'KYC_STORAGE_KEY',
      'must differ from ENCRYPTION_KEY and BLIND_INDEX_KEY'
    );
  }

  return problems;
}

// `FOO=` in a .env file means "not set".
function dropBlank(input: EnvSource): EnvSource {
  const source: EnvSource = {};
  for (const [name, value] of Object.entries(input)) {
    if (value !== undefined && value.trim() !== '') source[name] = value;
  }
  return source;
}

export function parseEnv(input: EnvSource): ParseResult {
  const source = dropBlank(input);
  const found = new Map<string, string>();

  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const name = String(issue.path[0] ?? 'environment');
      if (found.has(name)) continue;
      const missing = issue.path.length === 1 && source[name] === undefined;
      const entry = issue.path[1];
      const where = typeof entry === 'number' ? `entry ${entry + 1} ` : '';
      found.set(name, missing ? 'is required' : `${where}${issue.message}`);
    }
  }
  for (const [name, message] of requirements(source)) {
    if (!found.has(name)) found.set(name, message);
  }

  if (!parsed.success || found.size > 0) {
    return {
      ok: false,
      problems: [...found].map(([name, message]) => `${name}: ${message}`),
    };
  }

  const data = parsed.data;
  const isTest = data.NODE_ENV === 'test';
  const databaseUrl = isTest ? data.TEST_DATABASE_URL : data.DATABASE_URL;
  const redisUrlValue = isTest ? data.TEST_REDIS_URL : data.REDIS_URL;
  if (databaseUrl === undefined || redisUrlValue === undefined) {
    // requirements() makes this unreachable; it narrows the types.
    return { ok: false, problems: ['DATABASE_URL: is required'] };
  }
  return {
    ok: true,
    env: { ...data, DATABASE_URL: databaseUrl, REDIS_URL: redisUrlValue },
  };
}

export function formatProblems(problems: string[]): string {
  const lines = problems.map((problem) => `  - ${problem}`);
  return [
    `Invalid environment configuration: ${problems.length} problem(s).`,
    ...lines,
    'Fix .env (see .env.example) and start again. Values are never printed.',
    '',
  ].join('\n');
}
