import type { Prisma } from '../../generated/prisma/client';
import type { ProviderOutcome } from '../types';

export type PaymentsProvider = {
  /** Starts a hosted checkout (card, bank transfer, USSD). */
  initializeCheckout(input: {
    email: string;
    amount: Prisma.Decimal;
    reference: string;
    callbackUrl?: string;
  }): Promise<{
    authorizationUrl: string;
    accessCode: string;
    reference: string;
  }>;
  /** Asks the vendor what really happened. Call before crediting: compare amount, currency and reference. */
  verifyTransaction(reference: string): Promise<{
    reference: string;
    status: 'success' | 'failed' | 'abandoned' | 'pending';
    amount: Prisma.Decimal;
    currency: string;
  }>;
  createDedicatedAccount(input: {
    userId: string;
    email: string;
    firstName: string;
    lastName: string;
    phone: string;
  }): Promise<{
    bankName: string;
    accountNumber: string;
    accountName: string;
    providerRef: string;
  }>;
  listBanks(): Promise<{ name: string; code: string }[]>;
  /** Throws PROVIDER_REJECTED for an unknown account. */
  resolveBankAccount(input: {
    bankCode: string;
    accountNumber: string;
  }): Promise<{ accountName: string; accountNumber: string }>;
  /** A bank payout. `reference` is sent as the vendor's idempotency id. */
  transfer(input: {
    reference: string;
    amount: Prisma.Decimal;
    bankCode: string;
    accountNumber: string;
    accountName: string;
    reason?: string;
  }): Promise<ProviderOutcome>;
  verifyTransfer(reference: string): Promise<ProviderOutcome>;
};
