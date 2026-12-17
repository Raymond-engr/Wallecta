import type { Prisma } from '../../generated/prisma/client';
import type { ProviderOutcome } from '../types';

export type GiftCardCatalogItem = {
  brand: string;
  country: string;
  minUsd: Prisma.Decimal;
  maxUsd: Prisma.Decimal;
};

export type GiftCardsProvider = {
  listCatalog(): Promise<GiftCardCatalogItem[]>;
  /** Buys an e-code. On success, `data` holds `code` and optionally `pin`: encrypt before storing, never log. */
  buy(input: {
    brand: string;
    country: string;
    amountUsd: Prisma.Decimal;
    reference: string;
  }): Promise<ProviderOutcome>;
  /** Tier A buyback: submits the user's e-code for liquidation at the wholesale rate. */
  sell(input: {
    brand: string;
    country: string;
    amountUsd: Prisma.Decimal;
    code: string;
    pin?: string;
    reference: string;
  }): Promise<ProviderOutcome>;
  requery(
    reference: string,
    direction: 'BUY' | 'SELL'
  ): Promise<ProviderOutcome>;
};
