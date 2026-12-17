import type { Prisma } from '../../generated/prisma/client';
import type { ProviderOutcome, VendorBalance } from '../types';

export type BillKind =
  | 'AIRTIME'
  | 'DATA'
  | 'ELECTRICITY'
  | 'CABLE'
  | 'BETTING'
  | 'EXAM_PIN'
  | 'INTL_AIRTIME';

export type BillsProvider = {
  /** Resolves a meter, smartcard or betting account holder. Throws PROVIDER_REJECTED when unknown (PRD 6.1). */
  verifyCustomer(input: {
    billType: BillKind;
    serviceCode: string;
    customerId: string;
  }): Promise<{ customerName: string; details?: Record<string, string> }>;
  /** `reference` is sent as the vendor's idempotency id. A token or PIN comes back in `success.data` and must be stored encrypted. */
  purchase(input: {
    billType: BillKind;
    serviceCode: string;
    recipient: string;
    amount: Prisma.Decimal;
    planCode?: string;
    reference: string;
  }): Promise<ProviderOutcome>;
  requery(reference: string): Promise<ProviderOutcome>;
  getBalance(): Promise<VendorBalance>;
};
