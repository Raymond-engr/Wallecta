import { notBuilt, resolveProvider } from '../factory';
import type { ProviderContext } from '../types';
import { fakeCards } from './fake';
import type { CardsProvider } from './types';

export { fakeCards } from './fake';
export type { CardTransaction, CardsProvider } from './types';

/** The cards module agent replaces `notBuilt` with the Maplerad adapter. */
export function getCardsProvider(context?: ProviderContext): CardsProvider {
  return resolveProvider<CardsProvider>(
    'cards',
    fakeCards,
    () => {
      throw notBuilt('cards');
    },
    context
  );
}
