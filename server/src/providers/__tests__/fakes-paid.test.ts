import { beforeEach, describe, expect, it } from 'vitest';
import { Prisma } from '../../generated/prisma/client';
import {
  fakeBills,
  fakeCards,
  fakeCrypto,
  fakeEsims,
  fakeFlights,
  fakeGiftCards,
  fakePayments,
} from '..';
import type { FakeControl } from '../fake';
import type { ProviderOutcome } from '../types';

const D = (v: string | number) => new Prisma.Decimal(v);
const REF = 'WLT-20261211-ABC234';

type PaidCall = {
  name: string;
  control: FakeControl;
  call: () => Promise<ProviderOutcome>;
  requery: () => Promise<ProviderOutcome>;
};

const paid: PaidCall[] = [
  {
    name: 'payments.transfer',
    control: fakePayments.control,
    call: () =>
      fakePayments.transfer({
        reference: REF,
        amount: D(5000),
        bankCode: '999',
        accountNumber: '0123456789',
        accountName: 'A B',
      }),
    requery: () => fakePayments.verifyTransfer(REF),
  },
  {
    name: 'bills.purchase',
    control: fakeBills.control,
    call: () =>
      fakeBills.purchase({
        billType: 'AIRTIME',
        serviceCode: 'mtn',
        recipient: '08031234567',
        amount: D(500),
        reference: REF,
      }),
    requery: () => fakeBills.requery(REF),
  },
  {
    name: 'giftcards.buy',
    control: fakeGiftCards.control,
    call: () =>
      fakeGiftCards.buy({
        brand: 'Steam',
        country: 'US',
        amountUsd: D(20),
        reference: REF,
      }),
    requery: () => fakeGiftCards.requery(REF, 'BUY'),
  },
  {
    name: 'giftcards.sell',
    control: fakeGiftCards.control,
    call: () =>
      fakeGiftCards.sell({
        brand: 'Apple',
        country: 'US',
        amountUsd: D(50),
        code: 'SECRET-CODE',
        reference: REF,
      }),
    requery: () => fakeGiftCards.requery(REF, 'SELL'),
  },
  {
    name: 'esims.purchase',
    control: fakeEsims.control,
    call: () => fakeEsims.purchase({ planCode: 'GB-1GB-7D', reference: REF }),
    requery: () => fakeEsims.requery(REF),
  },
  {
    name: 'esims.topup',
    control: fakeEsims.control,
    call: () =>
      fakeEsims.topup({
        iccid: '8944000000000000001',
        planCode: 'GB-1GB-7D',
        reference: REF,
      }),
    requery: () => fakeEsims.requery(REF),
  },
  {
    name: 'flights.book',
    control: fakeFlights.control,
    call: () =>
      fakeFlights.book({
        offerId: 'o1',
        passengers: [{ passport: 'A1234567' }],
        reference: REF,
      }),
    requery: () => fakeFlights.requery(REF),
  },
  {
    name: 'cards.createCard',
    control: fakeCards.control,
    call: () =>
      fakeCards.createCard({
        reference: REF,
        brand: 'VISA',
        currency: 'USD',
        nameOnCard: 'A B',
      }),
    requery: () => fakeCards.requery(REF),
  },
  {
    name: 'cards.fundCard',
    control: fakeCards.control,
    call: () =>
      fakeCards.fundCard({
        providerCardId: 'c1',
        amountUsd: D(10),
        reference: REF,
      }),
    requery: () => fakeCards.requery(REF),
  },
  {
    name: 'crypto.buy',
    control: fakeCrypto.control,
    call: () =>
      fakeCrypto.buy({
        asset: 'USDT',
        network: 'TRC20',
        cryptoAmount: D(10),
        destinationWalletAddress: 'Taddr',
        reference: REF,
      }),
    requery: () => fakeCrypto.requery(REF),
  },
];

describe.each(paid)('$name', ({ control, call, requery }) => {
  beforeEach(() => control.reset());

  it('succeeds by default and echoes our reference as the provider reference', async () => {
    expect(await call()).toMatchObject({
      status: 'success',
      providerRef: `FAKE-${REF}`,
    });
  });

  it('can be told to fail definitively', async () => {
    control.queueNext('failed');
    expect(await call()).toMatchObject({
      status: 'failed',
      reason: expect.any(String) as string,
    });
  });

  it('can be told to stay pending, and a re-query is pending until it is settled', async () => {
    control.queueNext('pending');
    expect((await call()).status).toBe('pending');
    expect((await requery()).status).toBe('pending');
    control.settle(REF, { status: 'success', providerRef: 'X' });
    expect(await requery()).toEqual({ status: 'success', providerRef: 'X' });
  });

  it('plays a script in order, then returns to the default', async () => {
    control.queueNext('pending', 'failed');
    expect((await call()).status).toBe('pending');
    expect((await call()).status).toBe('failed');
    expect((await call()).status).toBe('success');
    control.setDefault('pending');
    expect((await call()).status).toBe('pending');
  });

  it('records the calls', async () => {
    await call();
    expect(control.calls).toHaveLength(1);
  });
});
