import { Prisma } from '../../generated/prisma/client';
import { FakeControl } from '../fake';
import type { PaymentsProvider } from './types';

export class FakePaymentsProvider implements PaymentsProvider {
  readonly control = new FakeControl();
  /** What each started checkout was for. A test "pays" by leaving the entry in place. */
  readonly checkouts = new Map<string, Prisma.Decimal>();

  initializeCheckout: PaymentsProvider['initializeCheckout'] = (input) =>
    this.control.lookup('initializeCheckout', input, () => {
      this.checkouts.set(input.reference, input.amount);
      return {
        authorizationUrl: `https://checkout.fake.test/${input.reference}`,
        accessCode: `ac_${input.reference}`,
        reference: input.reference,
      };
    });

  verifyTransaction: PaymentsProvider['verifyTransaction'] = (reference) =>
    this.control.lookup('verifyTransaction', reference, () => ({
      reference,
      status: 'success' as const,
      amount: this.checkouts.get(reference) ?? new Prisma.Decimal(0),
      currency: 'NGN',
    }));

  createDedicatedAccount: PaymentsProvider['createDedicatedAccount'] = (
    input
  ) =>
    this.control.lookup('createDedicatedAccount', input, () => ({
      bankName: 'Fake Bank',
      accountNumber: `99${input.userId.replace(/\D/g, '').padEnd(8, '0').slice(0, 8)}`,
      accountName: `${input.firstName} ${input.lastName}`,
      providerRef: `FAKE-DVA-${input.userId}`,
    }));

  listBanks: PaymentsProvider['listBanks'] = () =>
    this.control.lookup('listBanks', null, () => [
      { name: 'Fake Bank', code: '999' },
    ]);

  resolveBankAccount: PaymentsProvider['resolveBankAccount'] = (input) =>
    this.control.lookup('resolveBankAccount', input, () => ({
      accountName: 'FAKE ACCOUNT HOLDER',
      accountNumber: input.accountNumber,
    }));

  transfer: PaymentsProvider['transfer'] = (input) =>
    Promise.resolve(this.control.outcome('transfer', input));

  verifyTransfer: PaymentsProvider['verifyTransfer'] = (reference) =>
    Promise.resolve(this.control.requery('verifyTransfer', reference));
}

export const fakePayments = new FakePaymentsProvider();
