import type { Prisma } from '../../generated/prisma/client';
import type { ProviderOutcome } from '../types';

export type VerifiedTransaction = {
  reference: string;
  status: 'success' | 'failed' | 'abandoned' | 'pending' | 'reversed';
  /** Gross amount the customer paid, in naira. */
  amount: Prisma.Decimal;
  currency: string;
  /** Vendor channel: `card`, `bank`, `ussd`, `bank_transfer`, `dedicated_nuban`, `qr` ... */
  channel: string;
  /** What the gateway charged Wallecta for this payment, in naira. Zero while the vendor has not settled it. */
  feeNgn: Prisma.Decimal;
  /** The vendor's own id for the payment. */
  providerRef: string;
  /** The vendor customer, when the payment names one. */
  customerCode?: string;
  /** For a dedicated-account payment: the account number that received it. */
  receiverAccountNumber?: string;
};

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
  verifyTransaction(reference: string): Promise<VerifiedTransaction>;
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
  /** Registers a payout destination. No money moves. Throws like the other lookups. */
  createTransferRecipient(input: {
    bankCode: string;
    accountNumber: string;
    accountName: string;
  }): Promise<{ recipientCode: string }>;
  /** A bank payout. `reference` is sent as the vendor's idempotency id. */
  transfer(input: {
    reference: string;
    amount: Prisma.Decimal;
    bankCode: string;
    accountNumber: string;
    accountName: string;
    /** From `createTransferRecipient`. Created here when missing. */
    recipientCode?: string;
    reason?: string;
  }): Promise<ProviderOutcome>;
  /** Re-asks about a payout already started. Anything unclear is `pending`, never `failed`. */
  verifyTransfer(reference: string): Promise<ProviderOutcome>;
};
