import nodemailer, { type Transporter } from 'nodemailer';
import { AppError } from '../../common/errors';
import { env } from '../../config/env';
import { logger } from '../../config/logger';
import type { EmailMessage, EmailProvider } from './types';

/** Builds the real transport from SMTP_* settings. Port 465 uses implicit TLS; others use STARTTLS when offered. */
export function createSmtpTransport(): Transporter {
  const { SMTP_HOST, SMTP_USER, SMTP_PASS } = env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS || !env.EMAIL_FROM) {
    throw new AppError(
      'INTERNAL_ERROR',
      'SMTP_HOST, SMTP_USER, SMTP_PASS and EMAIL_FROM must be set to send email'
    );
  }
  const port = Number(env.SMTP_PORT ?? 465);
  return nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure: port === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
    connectionTimeout: 10_000,
    socketTimeout: 20_000,
  });
}

/** The transport can be passed in for tests. */
export function createSmtpEmailProvider(
  transport: Transporter = createSmtpTransport(),
  from: string = env.EMAIL_FROM ?? ''
): EmailProvider {
  return {
    async send(message: EmailMessage): Promise<void> {
      try {
        await transport.sendMail({
          from,
          to: message.to,
          subject: message.subject,
          html: message.html,
          text: message.text,
        });
      } catch (error) {
        // Only the reason is logged: the error object can carry the recipient and credentials.
        logger.error('Email could not be sent', {
          reason: error instanceof Error ? error.message : 'unknown',
        });
        throw new AppError(
          'PROVIDER_UNAVAILABLE',
          'The email could not be sent'
        );
      }
    },
  };
}
