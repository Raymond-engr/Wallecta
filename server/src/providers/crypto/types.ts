import type { Prisma } from '../../generated/prisma/client';
import type { ProviderOutcome } from '../types';

export type CryptoAsset = 'USDT' | 'USDC' | 'BTC' | 'SOL';
export type CryptoNetwork = 'TRC20' | 'BEP20' | 'SOL' | 'POLYGON' | 'BTC';

export type CryptoProvider = {
  /** Wholesale NGN per USD for buying and selling. The module subtracts or adds its own spread. */
  getRates(): Promise<{
    buyRateNgnPerUsd: Prisma.Decimal;
    sellRateNgnPerUsd: Prisma.Decimal;
  }>;
  /** Non-custodial buy: converts and sends on-chain straight to the user's own address. On success, `data.txHash` may be set. */
  buy(input: {
    asset: CryptoAsset;
    network: CryptoNetwork;
    cryptoAmount: Prisma.Decimal;
    destinationWalletAddress: string;
    reference: string;
  }): Promise<ProviderOutcome>;
  /** Locks a sell rate and gives a single-use deposit address. */
  createSellQuote(input: {
    asset: CryptoAsset;
    network: CryptoNetwork;
    cryptoAmount: Prisma.Decimal;
  }): Promise<{
    quoteId: string;
    rateNgnPerUsd: Prisma.Decimal;
    depositAddress: string;
    expiresAt: Date;
  }>;
  requery(reference: string): Promise<ProviderOutcome>;
};
