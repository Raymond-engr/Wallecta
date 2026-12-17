import type { Prisma } from '../../generated/prisma/client';
import type { ProviderOutcome, VendorBalance } from '../types';

export type CardTransaction = {
  id: string;
  amountUsd: Prisma.Decimal;
  merchant: string;
  status: string;
  at: string;
};

export type CardsProvider = {
  /** On success, `data` has providerCardId, brand, maskedPan, expiryMonth and expiryYear. */
  createCard(input: {
    reference: string;
    brand: 'MASTERCARD' | 'VISA';
    currency: 'USD' | 'NGN';
    nameOnCard: string;
  }): Promise<ProviderOutcome>;
  fundCard(input: {
    providerCardId: string;
    amountUsd: Prisma.Decimal;
    reference: string;
  }): Promise<ProviderOutcome>;
  /** No money moves, so a failure throws PROVIDER_UNAVAILABLE or PROVIDER_REJECTED. */
  setFrozen(input: { providerCardId: string; frozen: boolean }): Promise<void>;
  /** PAN and CVV. Never store, never log. Callers must have passed `requirePin`. */
  revealSensitive(providerCardId: string): Promise<{
    pan: string;
    cvv: string;
    expiryMonth: string;
    expiryYear: string;
  }>;
  listTransactions(providerCardId: string): Promise<CardTransaction[]>;
  requery(reference: string): Promise<ProviderOutcome>;
  getBalance(): Promise<VendorBalance>;
};
