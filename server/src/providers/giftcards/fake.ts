import { Prisma } from '../../generated/prisma/client';
import { FakeControl } from '../fake';
import type { GiftCardsProvider } from './types';

export class FakeGiftCardsProvider implements GiftCardsProvider {
  readonly control = new FakeControl();

  listCatalog: GiftCardsProvider['listCatalog'] = () =>
    this.control.lookup('listCatalog', null, () => [
      {
        brand: 'Apple',
        country: 'US',
        minUsd: new Prisma.Decimal(10),
        maxUsd: new Prisma.Decimal(500),
      },
      {
        brand: 'Steam',
        country: 'US',
        minUsd: new Prisma.Decimal(5),
        maxUsd: new Prisma.Decimal(100),
      },
    ]);

  buy: GiftCardsProvider['buy'] = (input) =>
    Promise.resolve(
      this.control.outcome('buy', input, {
        code: 'FAKE-GIFT-CODE-0001',
        pin: '4321',
      })
    );

  // The code being sold is not recorded in `control.calls`.
  sell: GiftCardsProvider['sell'] = (input) =>
    Promise.resolve(
      this.control.outcome('sell', {
        reference: input.reference,
        brand: input.brand,
      })
    );

  requery: GiftCardsProvider['requery'] = (reference) =>
    Promise.resolve(this.control.requery('requery', reference));
}

export const fakeGiftCards = new FakeGiftCardsProvider();
