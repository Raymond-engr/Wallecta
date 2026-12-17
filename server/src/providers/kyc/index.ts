import { notBuilt, resolveProvider } from '../factory';
import type { ProviderContext } from '../types';
import { fakeKyc } from './fake';
import type { KycProvider } from './types';

export { fakeKyc } from './fake';
export type { KycProvider, KycResult } from './types';

/** The kyc module agent replaces `notBuilt` with the Prembly or Dojah adapter chosen by KYC_PROVIDER. */
export function getKycProvider(context?: ProviderContext): KycProvider {
  return resolveProvider<KycProvider>(
    'kyc',
    fakeKyc,
    () => {
      throw notBuilt('kyc');
    },
    context
  );
}
