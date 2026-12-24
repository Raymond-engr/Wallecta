import { describe, expect, it, vi } from 'vitest';
import { Prisma } from '../../../generated/prisma/client';
import { createPaystackProvider } from '../paystack';
import { toKobo, toTransferReference } from '../paystack.helpers';
import { client, httpError, ok, REF } from './paystack.testkit';

vi.mock('../../../config/env', () => ({
  env: {
    PAYSTACK_SECRET_KEY: 'sk_test_x',
    PAYSTACK_BASE_URL: 'https://api.paystack.co',
    LOG_LEVEL: 'error',
    NODE_ENV: 'test',
  },
}));

const D = (v: string) => new Prisma.Decimal(v);

describe('kobo and references', () => {
  it('converts naira to whole kobo and refuses fractions of a kobo', () => {
    expect(toKobo(D('2500.5'))).toBe(250050);
    expect(() => toKobo(D('1.005'))).toThrow(/kobo/);
  });

  it('sends transfers under a lowercase reference of 16 to 50 characters', () => {
    expect(toTransferReference(REF)).toBe('wlt-20261215-abc234');
    expect(toTransferReference('SHORT')).toBeUndefined();
  });
});

describe('paystack adapter: lookups', () => {
  it('starts a checkout in kobo with the reference and restricted channels', async () => {
    const c = client({
      post: () =>
        ok({
          authorization_url: 'https://pay.test/x',
          access_code: 'ac',
          reference: REF,
        }),
    });
    const provider = createPaystackProvider(c.instance);
    const started = await provider.initializeCheckout({
      email: 'a@b.test',
      amount: D('1500.00'),
      reference: REF,
      callbackUrl: 'https://app.test/cb',
    });
    expect(started).toEqual({
      authorizationUrl: 'https://pay.test/x',
      accessCode: 'ac',
      reference: REF,
    });
    expect(c.post.mock.calls[0]?.[1]).toMatchObject({
      amount: 150000,
      reference: REF,
      currency: 'NGN',
      callback_url: 'https://app.test/cb',
    });
  });

  it('reads channel, the gateway fee and the receiving account from a verify answer', async () => {
    const c = client({
      get: () =>
        ok({
          id: 4099260516,
          status: 'success',
          reference: 'abc',
          amount: 500000,
          currency: 'NGN',
          channel: 'dedicated_nuban',
          fees: 7500,
          customer: { customer_code: 'CUS_1' },
          authorization: {
            channel: 'dedicated_nuban',
            receiver_bank_account_number: '9900112233',
          },
        }),
    });
    const verified = await createPaystackProvider(c.instance).verifyTransaction(
      'abc'
    );
    expect(verified).toMatchObject({
      status: 'success',
      currency: 'NGN',
      channel: 'dedicated_nuban',
      providerRef: '4099260516',
      customerCode: 'CUS_1',
      receiverAccountNumber: '9900112233',
    });
    expect(verified.amount.toFixed(2)).toBe('5000.00');
    expect(verified.feeNgn.toFixed(2)).toBe('75.00');
  });

  it('treats ongoing and unknown payment statuses as pending', async () => {
    const c = client({
      get: () =>
        ok({
          id: 1,
          status: 'ongoing',
          reference: 'abc',
          amount: 100,
          currency: 'NGN',
          channel: 'card',
          fees: null,
        }),
    });
    const verified = await createPaystackProvider(c.instance).verifyTransaction(
      'abc'
    );
    expect(verified.status).toBe('pending');
    expect(verified.feeNgn.toFixed(2)).toBe('0.00');
  });

  it('maps a vendor no to PROVIDER_REJECTED and a 5xx or odd answer to PROVIDER_UNAVAILABLE', async () => {
    const no = client({
      get: () => {
        throw httpError(422, 'Could not resolve account name');
      },
    });
    await expect(
      createPaystackProvider(no.instance).resolveBankAccount({
        bankCode: '057',
        accountNumber: '0000000000',
      })
    ).rejects.toMatchObject({
      code: 'PROVIDER_REJECTED',
      message: 'Could not resolve account name',
    });

    const down = client({
      get: () => {
        throw httpError(503, 'down');
      },
    });
    await expect(
      createPaystackProvider(down.instance).listBanks()
    ).rejects.toMatchObject({
      code: 'PROVIDER_UNAVAILABLE',
    });

    const odd = client({ get: () => ({ data: { unexpected: true } }) });
    await expect(
      createPaystackProvider(odd.instance).listBanks()
    ).rejects.toMatchObject({
      code: 'PROVIDER_UNAVAILABLE',
    });
  });

  it('pages through the banks with the cursor and skips inactive ones', async () => {
    const c = client({
      get: (_url, config) => {
        const next = (config as { params: { next?: string } }).params.next;
        return next
          ? ok([{ name: 'Zenith', code: '057', active: true }])
          : ok(
              [
                { name: 'Old', code: '001', active: false },
                { name: 'Access', code: '044', active: true },
              ],
              { next: 'cursor2' }
            );
      },
    });
    expect(await createPaystackProvider(c.instance).listBanks()).toEqual([
      { name: 'Access', code: '044' },
      { name: 'Zenith', code: '057' },
    ]);
    expect(c.get).toHaveBeenCalledTimes(2);
  });

  it('creates a customer then a dedicated account, falling back to the existing customer', async () => {
    const c = client({
      post: (url) => {
        if (url === '/customer')
          throw httpError(400, 'Customer already exists');
        return ok({
          bank: { name: 'Test Bank' },
          account_name: 'ADA OBI',
          account_number: '1234567890',
        });
      },
      get: () => ok({ customer_code: 'CUS_9' }),
    });
    const account = await createPaystackProvider(
      c.instance
    ).createDedicatedAccount({
      userId: 'u',
      email: 'a@b.test',
      firstName: 'Ada',
      lastName: 'Obi',
      phone: '+2348000000000',
    });
    expect(account).toEqual({
      bankName: 'Test Bank',
      accountNumber: '1234567890',
      accountName: 'ADA OBI',
      providerRef: 'CUS_9',
    });
    expect(c.post.mock.calls[1]?.[1]).toMatchObject({
      customer: 'CUS_9',
      preferred_bank: 'test-bank',
    });
  });

  it('says the account is being created when Paystack assigns it later', async () => {
    const c = client({
      post: (url) =>
        url === '/customer'
          ? ok({ customer_code: 'CUS_1' })
          : {
              data: {
                status: true,
                message: 'Assign dedicated account in progress',
              },
            },
    });
    await expect(
      createPaystackProvider(c.instance).createDedicatedAccount({
        userId: 'u',
        email: 'a@b.test',
        firstName: 'A',
        lastName: 'B',
        phone: '1',
      })
    ).rejects.toMatchObject({
      code: 'PROVIDER_UNAVAILABLE',
      message: expect.stringContaining('being created') as string,
    });
  });
});
