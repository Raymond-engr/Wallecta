import nodemailer from 'nodemailer';
import { describe, expect, it, vi } from 'vitest';
import { createSmtpEmailProvider } from '../email';

describe('SMTP email adapter', () => {
  it('hands the message to the transport with the configured sender', async () => {
    const transport = nodemailer.createTransport({ jsonTransport: true });
    const spy = vi.spyOn(transport, 'sendMail');
    await createSmtpEmailProvider(
      transport,
      'Wallecta <no-reply@wallecta.test>'
    ).send({
      to: 'ada@example.test',
      subject: 'Your code',
      html: '<p>123456</p>',
      text: '123456',
    });
    expect(spy).toHaveBeenCalledWith({
      from: 'Wallecta <no-reply@wallecta.test>',
      to: 'ada@example.test',
      subject: 'Your code',
      html: '<p>123456</p>',
      text: '123456',
    });
  });

  it('turns a transport failure into PROVIDER_UNAVAILABLE without leaking the reason', async () => {
    const transport = nodemailer.createTransport({ jsonTransport: true });
    vi.spyOn(transport, 'sendMail').mockRejectedValue(
      new Error('535 bad credentials for user smtp-user')
    );
    const provider = createSmtpEmailProvider(transport, 'x@y.test');
    await expect(
      provider.send({ to: 'a@b.test', subject: 's', html: 'h' })
    ).rejects.toMatchObject({
      code: 'PROVIDER_UNAVAILABLE',
      message: 'The email could not be sent',
    });
  });
});
