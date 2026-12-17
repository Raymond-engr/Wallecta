import type { Prisma } from '../../generated/prisma/client';
import type { ProviderOutcome, VendorBalance } from '../types';

export type FlightSearch = {
  tripType: 'ONE_WAY' | 'ROUND_TRIP';
  originIata: string;
  destinationIata: string;
  departureDate: string;
  returnDate?: string;
  adults: number;
  children?: number;
  infants?: number;
};

export type FlightOffer = {
  offerId: string;
  airlineName: string;
  departureAt: string;
  arrivalAt: string;
  baseFareNgn: Prisma.Decimal;
};

export type FlightsProvider = {
  search(input: FlightSearch): Promise<FlightOffer[]>;
  /** Re-prices an offer just before booking (the live fare lock). */
  revalidate(offerId: string): Promise<{
    offerId: string;
    available: boolean;
    baseFareNgn: Prisma.Decimal;
  }>;
  /** Books and issues. On success, `data` has pnrCode and eTicketNumber. Passenger data is personal: never log it. */
  book(input: {
    offerId: string;
    passengers: Record<string, unknown>[];
    reference: string;
  }): Promise<ProviderOutcome>;
  requery(reference: string): Promise<ProviderOutcome>;
  getBalance(): Promise<VendorBalance>;
};
