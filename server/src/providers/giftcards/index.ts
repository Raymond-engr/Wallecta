import { notBuilt, resolveProvider } from '../factory';
import type { ProviderContext } from '../types';
import { fakeGiftCards } from './fake';
import type { GiftCardsProvider } from './types';

export { fakeGiftCards } from './fake';
export type { GiftCardCatalogItem, GiftCardsProvider } from './types';

/** The giftcards module agent replaces `notBuilt` with the VTU.ng adapter, after checking that the vendor supports it (DECISIONS D-12). */
export function getGiftCardsProvider(
  context?: ProviderContext
): GiftCardsProvider {
  return resolveProvider<GiftCardsProvider>(
    'giftcards',
    fakeGiftCards,
    () => {
      throw notBuilt('giftcards');
    },
    context
  );
}
