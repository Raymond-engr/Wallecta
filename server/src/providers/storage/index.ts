import { AppError } from '../../common/errors';
import { env } from '../../config/env';
import { resolveProvider } from '../factory';
import type { ProviderContext } from '../types';
import { createLocalStorage } from './local';
import { createMemoryStorage } from './memory';
import type { StorageProvider } from './types';

export { assertSafeStorageDir, createLocalStorage } from './local';
export { createMemoryStorage } from './memory';
export type { StorageProvider } from './types';

/** One in-memory store for the whole process, like the other fake adapters. */
export const fakeStorage: StorageProvider = createMemoryStorage();

/**
 * The in-memory adapter in fake mode and for a review sandbox account (their files never reach the
 * disk). Live mode writes encrypted files under KYC_STORAGE_DIR with KYC_STORAGE_KEY; the
 * environment check makes both required then.
 */
export function getStorageProvider(context?: ProviderContext): StorageProvider {
  return resolveProvider<StorageProvider>(
    'storage',
    fakeStorage,
    () => {
      if (!env.KYC_STORAGE_DIR || !env.KYC_STORAGE_KEY) {
        throw new AppError(
          'INTERNAL_ERROR',
          'KYC_STORAGE_DIR and KYC_STORAGE_KEY are required for live storage'
        );
      }
      return createLocalStorage({
        dir: env.KYC_STORAGE_DIR,
        encryptionKey: Buffer.from(env.KYC_STORAGE_KEY, 'base64'),
      });
    },
    context
  );
}
