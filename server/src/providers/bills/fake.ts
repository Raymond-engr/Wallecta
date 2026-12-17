import { Prisma } from '../../generated/prisma/client';
import { FakeControl } from '../fake';
import type { BillsProvider } from './types';

export class FakeBillsProvider implements BillsProvider {
  readonly control = new FakeControl();

  verifyCustomer: BillsProvider['verifyCustomer'] = (input) =>
    this.control.lookup('verifyCustomer', input, () => ({
      customerName: 'FAKE CUSTOMER',
    }));

  purchase: BillsProvider['purchase'] = (input) =>
    Promise.resolve(
      this.control.outcome(
        'purchase',
        input,
        input.billType === 'ELECTRICITY'
          ? { token: '1234-5678-9012-3456', units: '12.5' }
          : undefined
      )
    );

  requery: BillsProvider['requery'] = (reference) =>
    Promise.resolve(this.control.requery('requery', reference));

  getBalance: BillsProvider['getBalance'] = () =>
    this.control.lookup('getBalance', null, () => ({
      balance: new Prisma.Decimal('1000000.00'),
      currency: 'NGN',
    }));
}

export const fakeBills = new FakeBillsProvider();
