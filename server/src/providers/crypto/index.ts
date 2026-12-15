import { notBuilt, resolveProvider } from '../factory';
import type { ProviderContext } from '../types';
import { fakeCrypto } from './fake';
import type { CryptoProvider } from './types';

export { fakeCrypto } from './fake';
export type { CryptoAsset, CryptoNetwork, CryptoProvider } from './types';

/** The crypto module agent replaces `notBuilt` with the Yellow Card adapter, after checking that the vendor supports it (DECISIONS D-12). */
export function getCryptoProvider(context?: ProviderContext): CryptoProvider {
  return resolveProvider<CryptoProvider>(
    'crypto',
    fakeCrypto,
    () => {
      throw notBuilt('crypto');
    },
    context
  );
}
