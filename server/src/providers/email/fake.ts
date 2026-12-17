import { env } from '../../config/env';
import { logger } from '../../config/logger';
import { AppError } from '../../common/errors';
import { FakeControl } from '../fake';
import type { EmailMessage, EmailProvider } from './types';

export class FakeEmailProvider implements EmailProvider {
  readonly control = new FakeControl();
  /** Every message "sent", newest last. Tests read the code out of it. */
  readonly outbox: EmailMessage[] = [];

  send = (message: EmailMessage): Promise<void> => {
    const behavior = this.control.behavior('send', {
      to: message.to,
      subject: message.subject,
    });
    if (behavior !== 'success')
      return Promise.reject(
        new AppError('PROVIDER_UNAVAILABLE', 'The email could not be sent')
      );
    this.outbox.push(message);
    // In development the text is the only way to read a code. Fake mode is refused in production.
    if (env.NODE_ENV !== 'production')
      logger.info('Fake email', {
        to: message.to,
        subject: message.subject,
        text: message.text,
      });
    return Promise.resolve();
  };

  last(): EmailMessage | undefined {
    return this.outbox.at(-1);
  }
}

export const fakeEmail = new FakeEmailProvider();
