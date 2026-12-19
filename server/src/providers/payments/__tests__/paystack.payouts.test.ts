import { AxiosError } from 'axios';
import { describe, expect, it, vi } from 'vitest';
import { Prisma } from '../../../generated/prisma/client';
import { createPaystackProvider } from '../paystack';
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

describe('paystack adapter: payouts', () => {
  const base = {
    reference: REF,
    amount: D('5000.00'),
    bankCode: '057',
    accountNumber: '0123456789',
    accountName: 'ADA OBI',
    recipientCode: 'RCP_1',
  };

  it('sends kobo, the lowercase reference and the recipient, and reports success', async () => {
    const c = client({
      post: () => ok({ status: 'success', transfer_code: 'TRF_1' }),
    });
    const outcome = await createPaystackProvider(c.instance).transfer(base);
    expect(outcome).toEqual({ status: 'success', providerRef: 'TRF_1' });
    expect(c.post.mock.calls[0]?.[1]).toMatchObject({
      source: 'balance',
      amount: 500000,
      recipient: 'RCP_1',
      reference: 'wlt-20261215-abc234',
    });
  });

  it.each([
    ['pending', 'pending'],
    ['otp', 'pending'],
    ['received', 'pending'],
    ['failed', 'failed'],
    ['reversed', 'failed'],
  ])('maps a %s transfer to %s', async (paystack, expected) => {
    const c = client({
      post: () => ok({ status: paystack, transfer_code: 'TRF_1' }),
    });
    expect(
      (await createPaystackProvider(c.instance).transfer(base)).status
    ).toBe(expected);
  });

  it('is failed only for an explicit vendor no, and pending for a timeout, a 5xx or a duplicate reference', async () => {
    const reject = client({
      post: () => {
        throw httpError(
          400,
          'Your balance is not enough to fulfil this request'
        );
      },
    });
    expect(
      await createPaystackProvider(reject.instance).transfer(base)
    ).toMatchObject({ status: 'failed' });

    const dup = client({
      post: () => {
        throw httpError(400, 'Transfer with this reference already exists');
      },
    });
    expect(await createPaystackProvider(dup.instance).transfer(base)).toEqual({
      status: 'pending',
    });

    const timeout = client({
      post: () => {
        throw new AxiosError('timeout', 'ECONNABORTED');
      },
    });
    expect(
      await createPaystackProvider(timeout.instance).transfer(base)
    ).toEqual({ status: 'pending' });

    const down = client({
      post: () => {
        throw httpError(502, 'bad gateway');
      },
    });
    expect(await createPaystackProvider(down.instance).transfer(base)).toEqual({
      status: 'pending',
    });
  });

  it('does not call Paystack when the reference or amount cannot be sent', async () => {
    const c = client({ post: () => ok({ status: 'success' }) });
    const provider = createPaystackProvider(c.instance);
    expect(
      await provider.transfer({ ...base, reference: 'SHORT' })
    ).toMatchObject({ status: 'failed' });
    expect(
      await provider.transfer({ ...base, amount: D('1.001') })
    ).toMatchObject({ status: 'failed' });
    expect(c.post).not.toHaveBeenCalled();
  });

  it('creates the recipient first when none was given, and fails only on a recipient rejection', async () => {
    const c = client({
      post: (url) =>
        url === '/transferrecipient'
          ? ok({ recipient_code: 'RCP_9' })
          : ok({ status: 'pending', transfer_code: 'TRF_2' }),
    });
    const { recipientCode: _unused, ...withoutRecipient } = base;
    void _unused;
    expect(
      await createPaystackProvider(c.instance).transfer(withoutRecipient)
    ).toEqual({ status: 'pending', providerRef: 'TRF_2' });
    expect(c.post.mock.calls[1]?.[1]).toMatchObject({ recipient: 'RCP_9' });

    const bad = client({
      post: () => {
        throw httpError(422, 'Invalid account');
      },
    });
    expect(
      await createPaystackProvider(bad.instance).transfer(withoutRecipient)
    ).toMatchObject({ status: 'failed' });
  });

  it('never decides a failure from a failed lookup: verifyTransfer says pending', async () => {
    for (const error of [
      httpError(404, 'Transfer not found'),
      httpError(401, 'bad key'),
      httpError(500, 'x'),
      new AxiosError('timeout'),
    ]) {
      const c = client({
        get: () => {
          throw error;
        },
      });
      expect(
        await createPaystackProvider(c.instance).verifyTransfer(REF)
      ).toEqual({ status: 'pending' });
    }
    const done = client({
      get: () => ok({ status: 'success', transfer_code: 'TRF_1' }),
    });
    expect(
      await createPaystackProvider(done.instance).verifyTransfer(REF)
    ).toEqual({ status: 'success', providerRef: 'TRF_1' });
    const failed = client({
      get: () => ok({ status: 'reversed', transfer_code: 'TRF_1' }),
    });
    expect(
      (await createPaystackProvider(failed.instance).verifyTransfer(REF)).status
    ).toBe('failed');
    expect(done.get.mock.calls[0]?.[0]).toBe(
      '/transfer/verify/wlt-20261215-abc234'
    );
  });
});
