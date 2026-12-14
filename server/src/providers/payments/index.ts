import { notBuilt, resolveProvider } from '../factory';
import type { ProviderContext } from '../types';
import { fakePayments } from './fake';
import type { PaymentsProvider } from './types';

export { fakePayments } from './fake';
export type { PaymentsProvider } from './types';

/** The payments module agent replaces `notBuilt` with the Paystack adapter. */
export function getPaymentsProvider(
  context?: ProviderContext
): PaymentsProvider {
  return resolveProvider<PaymentsProvider>(
    'payments',
    fakePayments,
    () => {
      throw notBuilt('payments');
    },
    context
  );
}
