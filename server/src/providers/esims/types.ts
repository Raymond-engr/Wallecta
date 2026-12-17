import type { Prisma } from '../../generated/prisma/client';
import type { ProviderOutcome, VendorBalance } from '../types';

export type EsimPlan = {
  planCode: string;
  name: string;
  countryCode: string;
  dataVolumeMb: number;
  validityDays: number;
  priceNgn: Prisma.Decimal;
};

export type EsimsProvider = {
  listDestinations(): Promise<{ countryCode: string; name: string }[]>;
  listPlans(countryCode: string): Promise<EsimPlan[]>;
  /** On success, `data` has iccid, lpaString, smdpAddress, activationCode and qrCodeUrl (PRD 6.3). */
  purchase(input: {
    planCode: string;
    reference: string;
  }): Promise<ProviderOutcome>;
  topup(input: {
    iccid: string;
    planCode: string;
    reference: string;
  }): Promise<ProviderOutcome>;
  requery(reference: string): Promise<ProviderOutcome>;
  getBalance(): Promise<VendorBalance>;
};
