import dotenv from 'dotenv';

/**
 * Runs before every test file. Under NODE_ENV=test the env needs TEST_DATABASE_URL and
 * TEST_REDIS_URL, and those become the database and Redis the app uses, so a test can never reach
 * development data. Without them, unreachable placeholders keep the app importable: the unit tests
 * run and the integration tests skip themselves (WALLECTA_TEST_INFRA stays "0").
 */

dotenv.config({ quiet: true });

const hasInfra = Boolean(
  process.env.TEST_DATABASE_URL && process.env.TEST_REDIS_URL
);

const infraDefaults: Record<string, string> = {
  TEST_DATABASE_URL:
    'postgresql://placeholder:placeholder@127.0.0.1:1/placeholder',
  TEST_REDIS_URL: 'redis://127.0.0.1:1',
};

const testOverrides: Record<string, string> = {
  LOG_LEVEL: 'error',
  API_URL: 'http://localhost:5000',
  WEB_MAIN_ORIGIN: 'https://wallecta.test',
  CORS_ORIGINS: 'https://wallecta.test,https://app.wallecta.test',
  JWT_ACCESS_SECRET: 'test-access-secret-that-is-at-least-32-chars',
  ENCRYPTION_KEY: Buffer.alloc(32, 1).toString('base64'),
  BLIND_INDEX_KEY: Buffer.alloc(32, 2).toString('base64'),
  PROVIDERS_MODE: 'fake',
  PAYSTACK_SECRET_KEY: 'sk_test_unit_test_secret',
};

process.env.NODE_ENV = 'test';
for (const [key, value] of Object.entries(infraDefaults)) {
  process.env[key] ||= value;
}
for (const [key, value] of Object.entries(testOverrides)) {
  process.env[key] = value;
}
process.env.WALLECTA_TEST_INFRA = hasInfra ? '1' : '0';
