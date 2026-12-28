import { resolveProvider } from '../factory';
import type { ProviderContext } from '../types';
import { fakePayments } from './fake';
import { createPaystackProvider } from './paystack';
import type { PaymentsProvider } from './types';

export { fakePayments } from './fake';
export { createPaystackProvider } from './paystack';
export type { PaymentsProvider, VerifiedTransaction } from './types';

export function getPaymentsProvider(
  context?: ProviderContext
): PaymentsProvider {
  return resolveProvider<PaymentsProvider>(
    'payments',
    fakePayments,
    () => createPaystackProvider(),
    context
  );
}
