import { Prisma } from '../../generated/prisma/client';
import { FakeControl } from '../fake';
import type { EsimsProvider } from './types';

export class FakeEsimsProvider implements EsimsProvider {
  readonly control = new FakeControl();

  listDestinations: EsimsProvider['listDestinations'] = () =>
    this.control.lookup('listDestinations', null, () => [
      { countryCode: 'GB', name: 'United Kingdom' },
    ]);

  listPlans: EsimsProvider['listPlans'] = (countryCode) =>
    this.control.lookup('listPlans', countryCode, () => [
      {
        planCode: `${countryCode}-1GB-7D`,
        name: '1 GB, 7 days',
        countryCode,
        dataVolumeMb: 1024,
        validityDays: 7,
        priceNgn: new Prisma.Decimal('4500.00'),
      },
    ]);

  purchase: EsimsProvider['purchase'] = (input) =>
    Promise.resolve(
      this.control.outcome('purchase', input, {
        iccid: '8944000000000000001',
        lpaString: 'LPA:1$smdp.fake.test$FAKE-ACTIVATION',
        smdpAddress: 'smdp.fake.test',
        activationCode: 'FAKE-ACTIVATION',
        qrCodeUrl: 'https://esim.fake.test/qr/8944000000000000001.png',
      })
    );

  topup: EsimsProvider['topup'] = (input) =>
    Promise.resolve(this.control.outcome('topup', input));

  requery: EsimsProvider['requery'] = (reference) =>
    Promise.resolve(this.control.requery('requery', reference));

  getBalance: EsimsProvider['getBalance'] = () =>
    this.control.lookup('getBalance', null, () => ({
      balance: new Prisma.Decimal('500000.00'),
      currency: 'NGN',
    }));
}

export const fakeEsims = new FakeEsimsProvider();
