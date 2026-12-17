import { Prisma } from '../../generated/prisma/client';
import { FakeControl } from '../fake';
import type { CryptoProvider } from './types';

export class FakeCryptoProvider implements CryptoProvider {
  readonly control = new FakeControl();

  getRates: CryptoProvider['getRates'] = () =>
    this.control.lookup('getRates', null, () => ({
      buyRateNgnPerUsd: new Prisma.Decimal('1620.00'),
      sellRateNgnPerUsd: new Prisma.Decimal('1560.00'),
    }));

  buy: CryptoProvider['buy'] = (input) =>
    Promise.resolve(
      this.control.outcome(
        'buy',
        {
          reference: input.reference,
          asset: input.asset,
          network: input.network,
        },
        { txHash: `0xfake${input.reference}` }
      )
    );

  createSellQuote: CryptoProvider['createSellQuote'] = (input) =>
    this.control.lookup(
      'createSellQuote',
      { asset: input.asset, network: input.network },
      () => ({
        quoteId: 'fake-quote-1',
        rateNgnPerUsd: new Prisma.Decimal('1560.00'),
        depositAddress: 'fake-deposit-address',
        expiresAt: new Date(Date.now() + 20 * 60 * 1000),
      })
    );

  requery: CryptoProvider['requery'] = (reference) =>
    Promise.resolve(this.control.requery('requery', reference));
}

export const fakeCrypto = new FakeCryptoProvider();
