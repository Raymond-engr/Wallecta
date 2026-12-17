import { beforeEach, describe, expect, it } from 'vitest';
import { Prisma } from '../../generated/prisma/client';
import {
  fakeBills,
  fakeCards,
  fakeEmail,
  fakeEsims,
  fakeFlights,
  fakeGiftCards,
  fakeKyc,
  fakePayments,
  fakePush,
} from '..';

const D = (v: string | number) => new Prisma.Decimal(v);
const REF = 'WLT-20261211-ABC234';

describe('what a success carries', () => {
  beforeEach(() => {
    fakeEsims.control.reset();
    fakeGiftCards.control.reset();
    fakeFlights.control.reset();
    fakeCards.control.reset();
  });

  it('an eSIM purchase has the install details of PRD 6.3', async () => {
    const outcome = await fakeEsims.purchase({ planCode: 'p', reference: REF });
    expect(outcome).toMatchObject({
      data: {
        iccid: expect.any(String) as string,
        lpaString: expect.stringMatching(/^LPA:/) as string,
        smdpAddress: expect.any(String) as string,
        activationCode: expect.any(String) as string,
        qrCodeUrl: expect.any(String) as string,
      },
    });
  });

  it('a gift card purchase has a code, and a sale does not leak the code into the call log', async () => {
    expect(
      await fakeGiftCards.buy({
        brand: 'Steam',
        country: 'US',
        amountUsd: D(5),
        reference: REF,
      })
    ).toMatchObject({ data: { code: expect.any(String) as string } });
    await fakeGiftCards.sell({
      brand: 'Apple',
      country: 'US',
      amountUsd: D(5),
      code: 'SECRET-CODE',
      pin: '9999',
      reference: 'R2',
    });
    expect(JSON.stringify(fakeGiftCards.control.calls)).not.toContain(
      'SECRET-CODE'
    );
  });

  it('a flight booking has a PNR and does not log passenger data', async () => {
    expect(
      await fakeFlights.book({
        offerId: 'o',
        passengers: [{ passport: 'A1234567' }],
        reference: REF,
      })
    ).toMatchObject({ data: { pnrCode: expect.any(String) as string } });
    expect(JSON.stringify(fakeFlights.control.calls)).not.toContain('A1234567');
  });

  it('a card creation has the card ids', async () => {
    expect(
      await fakeCards.createCard({
        reference: REF,
        brand: 'VISA',
        currency: 'USD',
        nameOnCard: 'A',
      })
    ).toMatchObject({
      data: {
        providerCardId: expect.any(String) as string,
        maskedPan: expect.any(String) as string,
      },
    });
  });
});

describe('lookups', () => {
  beforeEach(() => {
    fakeBills.control.reset();
    fakePayments.control.reset();
  });

  it('work by default', async () => {
    expect(
      (
        await fakeBills.verifyCustomer({
          billType: 'ELECTRICITY',
          serviceCode: 'ikeja',
          customerId: '1234',
        })
      ).customerName
    ).toBeTruthy();
    expect(
      await fakePayments.resolveBankAccount({
        bankCode: '999',
        accountNumber: '0123456789',
      })
    ).toMatchObject({ accountName: expect.any(String) as string });
  });

  it('a vendor "no" is PROVIDER_REJECTED and an outage is PROVIDER_UNAVAILABLE', async () => {
    fakeBills.control.queueNext('rejected', 'unavailable', 'failed', 'pending');
    const input = {
      billType: 'ELECTRICITY' as const,
      serviceCode: 'x',
      customerId: '1',
    };
    await expect(fakeBills.verifyCustomer(input)).rejects.toMatchObject({
      code: 'PROVIDER_REJECTED',
      status: 422,
    });
    await expect(fakeBills.verifyCustomer(input)).rejects.toMatchObject({
      code: 'PROVIDER_UNAVAILABLE',
      status: 502,
    });
    await expect(fakeBills.verifyCustomer(input)).rejects.toMatchObject({
      code: 'PROVIDER_REJECTED',
    });
    await expect(fakeBills.verifyCustomer(input)).rejects.toMatchObject({
      code: 'PROVIDER_UNAVAILABLE',
    });
  });

  it('checkout verification returns the amount that was started, so a test can compare it', async () => {
    const started = await fakePayments.initializeCheckout({
      email: 'a@b.test',
      amount: D('2500.00'),
      reference: REF,
    });
    expect(started.authorizationUrl).toContain(REF);
    const verified = await fakePayments.verifyTransaction(REF);
    expect(verified).toMatchObject({ status: 'success', currency: 'NGN' });
    expect(verified.amount.toFixed(2)).toBe('2500.00');
  });
});

describe('kyc', () => {
  it('can verify, reject, stay pending, or be unavailable', async () => {
    fakeKyc.control.reset();
    const person = { nin: '12345678901', firstName: 'Ada', lastName: 'Obi' };
    expect((await fakeKyc.verifyNin(person)).status).toBe('VERIFIED');
    fakeKyc.control.queueNext('rejected', 'pending', 'unavailable');
    expect(await fakeKyc.verifyNin(person)).toMatchObject({
      status: 'REJECTED',
      reason: expect.any(String) as string,
    });
    expect(
      (
        await fakeKyc.verifyBvn({
          bvn: '12345678901',
          firstName: 'Ada',
          lastName: 'Obi',
        })
      ).status
    ).toBe('PENDING');
    await expect(fakeKyc.verifyNin(person)).rejects.toMatchObject({
      code: 'PROVIDER_UNAVAILABLE',
    });
    expect(JSON.stringify(fakeKyc.control.calls)).not.toContain('12345678901');
  });
});

describe('push and email', () => {
  it('push reports a dead token per message', async () => {
    fakePush.control.reset();
    const results = await fakePush.send([
      { to: 'ExponentPushToken[ok]', title: 't', body: 'b' },
      { to: 'ExponentPushToken[DeadToken]', title: 't', body: 'b' },
    ]);
    expect(results.map((r) => r.status)).toEqual(['ok', 'error']);
    expect(results[1]?.error).toBe('DeviceNotRegistered');
  });

  it('email keeps an outbox and can be made to fail', async () => {
    fakeEmail.control.reset();
    await fakeEmail.send({
      to: 'a@b.test',
      subject: 'Code',
      html: '<p>1</p>',
      text: '123456',
    });
    expect(fakeEmail.last()).toMatchObject({ to: 'a@b.test', text: '123456' });
    fakeEmail.control.queueNext('unavailable');
    await expect(
      fakeEmail.send({ to: 'a@b.test', subject: 's', html: '' })
    ).rejects.toMatchObject({ code: 'PROVIDER_UNAVAILABLE' });
  });
});
