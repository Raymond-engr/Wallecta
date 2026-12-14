import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { env } from '../../../config/env';
import {
  getWebhookVerifier,
  paystackVerifier,
  registerWebhookVerifier,
} from '../webhooks.verifiers';

const body = Buffer.from(
  JSON.stringify({
    event: 'charge.success',
    data: { id: 302961, reference: 'WLT-20261211-ABC234' },
  })
);
const sign = (raw: Buffer, secret = env.PAYSTACK_SECRET_KEY ?? '') =>
  createHmac('sha512', secret).update(raw).digest('hex');

describe('Paystack verifier', () => {
  it('accepts a signature made over the raw bytes with the secret key', () => {
    expect(
      paystackVerifier.verify(body, { 'x-paystack-signature': sign(body) })
    ).toBe(true);
  });

  it('refuses a wrong secret, a changed byte, a missing header, and re-serialised JSON', () => {
    expect(
      paystackVerifier.verify(body, {
        'x-paystack-signature': sign(body, 'another-secret'),
      })
    ).toBe(false);
    expect(
      paystackVerifier.verify(Buffer.concat([body, Buffer.from(' ')]), {
        'x-paystack-signature': sign(body),
      })
    ).toBe(false);
    expect(paystackVerifier.verify(body, {})).toBe(false);
    expect(paystackVerifier.verify(body, { 'x-paystack-signature': '' })).toBe(
      false
    );
    const pretty = Buffer.from(
      JSON.stringify(JSON.parse(body.toString()), null, 2)
    );
    expect(
      paystackVerifier.verify(pretty, { 'x-paystack-signature': sign(body) })
    ).toBe(false);
  });

  it('builds the event id from the event type and the object id', () => {
    expect(paystackVerifier.describe(JSON.parse(body.toString()))).toEqual({
      eventId: 'charge.success:302961',
      eventType: 'charge.success',
    });
    expect(
      paystackVerifier.describe({
        event: 'transfer.success',
        data: { transfer_code: 'TRF_x' },
      })?.eventId
    ).toBe('transfer.success:TRF_x');
    // The same number under two event types must not collide.
    expect(
      paystackVerifier.describe({ event: 'transfer.success', data: { id: 5 } })
        ?.eventId
    ).not.toBe(
      paystackVerifier.describe({ event: 'charge.success', data: { id: 5 } })
        ?.eventId
    );
  });

  it.each([
    null,
    'text',
    {},
    { event: '' },
    { event: 'charge.success' },
    { event: 'charge.success', data: {} },
  ])('does not recognise %j', (payload) => {
    expect(paystackVerifier.describe(payload)).toBeNull();
  });
});

describe('providers without a registered scheme', () => {
  it('are refused, until their module registers the vendor scheme', () => {
    const headers = { 'x-signature': 'anything' };
    expect(getWebhookVerifier('MAPLERAD').verify(body, headers)).toBe(false);
    registerWebhookVerifier('YELLOWCARD', {
      verify: () => true,
      describe: () => ({ eventId: 'a:1', eventType: 'a' }),
    });
    expect(getWebhookVerifier('YELLOWCARD').verify(body, headers)).toBe(true);
    registerWebhookVerifier('YELLOWCARD', {
      verify: () => false,
      describe: () => null,
    });
  });
});
