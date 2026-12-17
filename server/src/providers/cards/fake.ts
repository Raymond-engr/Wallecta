import { Prisma } from '../../generated/prisma/client';
import { FakeControl } from '../fake';
import type { CardsProvider } from './types';

export class FakeCardsProvider implements CardsProvider {
  readonly control = new FakeControl();

  createCard: CardsProvider['createCard'] = (input) =>
    Promise.resolve(
      this.control.outcome(
        'createCard',
        {
          reference: input.reference,
          brand: input.brand,
          currency: input.currency,
        },
        {
          providerCardId: `fake-card-${input.reference}`,
          brand: input.brand,
          maskedPan: '5399 83** **** 0001',
          expiryMonth: '12',
          expiryYear: '2029',
        }
      )
    );

  fundCard: CardsProvider['fundCard'] = (input) =>
    Promise.resolve(this.control.outcome('fundCard', input));

  setFrozen: CardsProvider['setFrozen'] = (input) =>
    this.control.lookup('setFrozen', input, () => undefined);

  // The fake card number is clearly not a real one.
  revealSensitive: CardsProvider['revealSensitive'] = (providerCardId) =>
    this.control.lookup('revealSensitive', providerCardId, () => ({
      pan: '4000000000000002',
      cvv: '123',
      expiryMonth: '12',
      expiryYear: '2029',
    }));

  listTransactions: CardsProvider['listTransactions'] = (providerCardId) =>
    this.control.lookup('listTransactions', providerCardId, () => []);

  requery: CardsProvider['requery'] = (reference) =>
    Promise.resolve(this.control.requery('requery', reference));

  getBalance: CardsProvider['getBalance'] = () =>
    this.control.lookup('getBalance', null, () => ({
      balance: new Prisma.Decimal('10000.00'),
      currency: 'USD',
    }));
}

export const fakeCards = new FakeCardsProvider();
