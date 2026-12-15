import { describe } from 'vitest';

/** True when TEST_DATABASE_URL and TEST_REDIS_URL were really set (see tests/setup.ts), so integration tests can run. */
export const hasInfra = process.env.WALLECTA_TEST_INFRA === '1';

export const describeIntegration = hasInfra ? describe : describe.skip;
