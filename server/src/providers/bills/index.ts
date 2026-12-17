import { notBuilt, resolveProvider } from '../factory';
import type { ProviderContext } from '../types';
import { fakeBills } from './fake';
import type { BillsProvider } from './types';

export { fakeBills } from './fake';
export type { BillKind, BillsProvider } from './types';

/** The bills module agent replaces `notBuilt` with the VTU.ng adapter (and Reloadly for international airtime). */
export function getBillsProvider(context?: ProviderContext): BillsProvider {
  return resolveProvider<BillsProvider>(
    'bills',
    fakeBills,
    () => {
      throw notBuilt('bills');
    },
    context
  );
}
