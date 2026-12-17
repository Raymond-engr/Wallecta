import { Prisma } from '../../generated/prisma/client';
import { FakeControl } from '../fake';
import type { FlightsProvider } from './types';

export class FakeFlightsProvider implements FlightsProvider {
  readonly control = new FakeControl();

  search: FlightsProvider['search'] = (input) =>
    this.control.lookup(
      'search',
      { from: input.originIata, to: input.destinationIata },
      () => [
        {
          offerId: `FAKE-OFFER-${input.originIata}-${input.destinationIata}`,
          airlineName: 'Fake Air',
          departureAt: `${input.departureDate}T08:00:00+01:00`,
          arrivalAt: `${input.departureDate}T09:30:00+01:00`,
          baseFareNgn: new Prisma.Decimal('85000.00'),
        },
      ]
    );

  revalidate: FlightsProvider['revalidate'] = (offerId) =>
    this.control.lookup('revalidate', offerId, () => ({
      offerId,
      available: true,
      baseFareNgn: new Prisma.Decimal('85000.00'),
    }));

  // Passenger details are not recorded in `control.calls`.
  book: FlightsProvider['book'] = (input) =>
    Promise.resolve(
      this.control.outcome(
        'book',
        { reference: input.reference, offerId: input.offerId },
        { pnrCode: 'FAKE12', eTicketNumber: '0000000000001' }
      )
    );

  requery: FlightsProvider['requery'] = (reference) =>
    Promise.resolve(this.control.requery('requery', reference));

  getBalance: FlightsProvider['getBalance'] = () =>
    this.control.lookup('getBalance', null, () => ({
      balance: new Prisma.Decimal('2000000.00'),
      currency: 'NGN',
    }));
}

export const fakeFlights = new FakeFlightsProvider();
