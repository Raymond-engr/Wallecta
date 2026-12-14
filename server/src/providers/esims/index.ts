import { notBuilt, resolveProvider } from '../factory';
import type { ProviderContext } from '../types';
import { fakeEsims } from './fake';
import type { EsimsProvider } from './types';

export { fakeEsims } from './fake';
export type { EsimPlan, EsimsProvider } from './types';

/** The esims module agent replaces `notBuilt` with the Fleexa adapter. */
export function getEsimsProvider(context?: ProviderContext): EsimsProvider {
  return resolveProvider<EsimsProvider>(
    'esims',
    fakeEsims,
    () => {
      throw notBuilt('esims');
    },
    context
  );
}
