import { env } from './env';

// CAC-gated capabilities (PRD 1.3). Everything reads the flags from here.
export const features = {
  dedicatedVirtualAccounts: env.FEATURE_DEDICATED_VIRTUAL_ACCOUNTS,
  autoBankPayouts: env.FEATURE_AUTO_BANK_PAYOUTS,
  virtualCards: env.FEATURE_VIRTUAL_CARDS,
  cryptoRamp: env.FEATURE_CRYPTO_RAMP,
} as const;

export type FeatureName = keyof typeof features;
