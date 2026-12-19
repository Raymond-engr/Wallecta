import { createHash } from 'node:crypto';
import { Prisma } from '../../generated/prisma/client';
import { FakeControl } from '../fake';
import type { PaymentsProvider, VerifiedTransaction } from './types';

/** A stable 10-digit number per user. Hashed, because user ids are time-ordered and share their first digits. */
function fakeAccountNumber(userId: string): string {
  const n = parseInt(
    createHash('sha1').update(userId).digest('hex').slice(0, 8),
    16
  );
  return `99${String(n % 1e8).padStart(8, '0')}`;
}

export class FakePaymentsProvider implements PaymentsProvider {
  readonly control = new FakeControl();
  /** What each started checkout was for. A test "pays" by leaving the entry in place. */
  readonly checkouts = new Map<string, Prisma.Decimal>();
  /** What a test says about a payment: channel, fee, or a payment that had no checkout (a dedicated account). */
  readonly payments = new Map<
    string,
    Partial<Omit<VerifiedTransaction, 'reference'>>
  >();

  /** Records a payment the fake vendor will report on verify. */
  setPayment(
    reference: string,
    details: Partial<Omit<VerifiedTransaction, 'reference'>>
  ): void {
    this.payments.set(reference, details);
  }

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
      channel: 'card',
      feeNgn: new Prisma.Decimal(0),
      providerRef: `FAKE-PAY-${reference}`,
      ...this.payments.get(reference),
    }));

  createDedicatedAccount: PaymentsProvider['createDedicatedAccount'] = (
    input
  ) =>
    this.control.lookup('createDedicatedAccount', input, () => ({
      bankName: 'Fake Bank',
      accountNumber: fakeAccountNumber(input.userId),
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

  createTransferRecipient: PaymentsProvider['createTransferRecipient'] = (
    input
  ) =>
    this.control.lookup('createTransferRecipient', input, () => ({
      recipientCode: `RCP_FAKE_${input.accountNumber}`,
    }));

  transfer: PaymentsProvider['transfer'] = (input) =>
    Promise.resolve(this.control.outcome('transfer', input));

  verifyTransfer: PaymentsProvider['verifyTransfer'] = (reference) =>
    Promise.resolve(this.control.requery('verifyTransfer', reference));
}

export const fakePayments = new FakePaymentsProvider();
