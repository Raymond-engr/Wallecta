import type { OtpPurpose } from '../../common/utils/otp';
import { renderEmail } from './layout';

/** A finished email: the subject, and the HTML and plain-text bodies from `renderEmail`. */
export type RenderedEmail = { subject: string; html: string; text: string };

const greeting = (firstName: string) =>
  firstName.trim() ? `Hi ${firstName.trim()},` : 'Hi,';

function build(
  subject: string,
  content: Parameters<typeof renderEmail>[0]
): RenderedEmail {
  return { subject, ...renderEmail(content) };
}

type OtpCopy = { subject: string; title: string; intro: string };

// One wording per OtpPurpose (common/utils/otp). The code itself is never part of a subject line.
const OTP_COPY: Record<OtpPurpose, OtpCopy> = {
  VERIFY_EMAIL: {
    subject: 'Verify your Wallecta email',
    title: 'Verify your email',
    intro: 'Use this code to verify your email address and finish signing up.',
  },
  LOGIN_DEVICE: {
    subject: 'Your Wallecta login code',
    title: 'Confirm it is you',
    intro: 'Use this code to finish signing in to your Wallecta account.',
  },
  PASSWORD_RESET: {
    subject: 'Reset your Wallecta password',
    title: 'Reset your password',
    intro: 'Use this code to choose a new password for your Wallecta account.',
  },
  WITHDRAWAL: {
    subject: 'Confirm your Wallecta withdrawal',
    title: 'Confirm your withdrawal',
    intro: 'Use this code to confirm the withdrawal you just requested.',
  },
  CRYPTO_PAYOUT: {
    subject: 'Confirm your Wallecta payout',
    title: 'Confirm your payout',
    intro: 'Use this code to confirm the crypto payout you just requested.',
  },
};

/**
 * Verification, login, password reset, withdrawal and crypto payout codes. The OTP email is the
 * one place an OTP is sent: it never goes in a push, a notification row, a job or a log.
 * The caller (auth, wallet, crypto) passes the plain code from `issueOtp`.
 */
export function renderOtpEmail(input: {
  purpose: OtpPurpose;
  firstName: string;
  code: string;
  expiresInMinutes?: number;
}): RenderedEmail {
  const copy = OTP_COPY[input.purpose];
  const minutes = input.expiresInMinutes ?? 10;
  return build(copy.subject, {
    title: copy.title,
    preheader: `Your code expires in ${minutes} minutes`,
    paragraphs: [
      greeting(input.firstName),
      copy.intro,
      `The code expires in ${minutes} minutes. Wallecta will never ask you for it by phone, chat or email.`,
    ],
    code: input.code,
    footerNote:
      'If you did not ask for this code, ignore this email and do not share the code with anyone.',
  });
}

export function renderPinLockedEmail(input: {
  firstName: string;
}): RenderedEmail {
  return build('Your Wallecta transaction PIN is locked', {
    title: 'Transaction PIN locked',
    preheader: 'Too many wrong PIN attempts',
    paragraphs: [
      greeting(input.firstName),
      'Your transaction PIN was locked for 30 minutes after 5 wrong attempts.',
      'You can try again once the lock ends. If this was not you, change your password and contact support.',
    ],
  });
}

type MoneyEmailInput = {
  firstName: string;
  /** A decimal string such as "5000.00". Shown as NGN. */
  amount?: string;
  reference?: string;
};

const amountLine = (input: MoneyEmailInput) =>
  input.amount ? `Amount: NGN ${input.amount}` : undefined;
const referenceLine = (input: MoneyEmailInput) =>
  input.reference ? `Reference: ${input.reference}` : undefined;

const present = (lines: (string | undefined)[]): string[] =>
  lines.filter((line): line is string => Boolean(line));

export function renderWithdrawalQueuedEmail(
  input: MoneyEmailInput
): RenderedEmail {
  return build('Your Wallecta withdrawal is being processed', {
    title: 'Withdrawal received',
    preheader: 'We are processing your withdrawal',
    paragraphs: present([
      greeting(input.firstName),
      'We received your withdrawal request and it is being processed.',
      amountLine(input),
      referenceLine(input),
      'You will get another email when the money is on its way to your bank.',
    ]),
  });
}

export function renderWithdrawalCompletedEmail(
  input: MoneyEmailInput
): RenderedEmail {
  return build('Your Wallecta withdrawal is complete', {
    title: 'Withdrawal complete',
    preheader: 'Your money has been sent to your bank',
    paragraphs: present([
      greeting(input.firstName),
      'Your withdrawal was completed and sent to your bank account.',
      amountLine(input),
      referenceLine(input),
      'Some banks take a few minutes to show the credit.',
    ]),
  });
}

/** The public email link of decision D-20. The link is the secret: it must not be logged or queued. */
export function renderAccountDeletionEmail(input: {
  firstName: string;
  url: string;
  expiresInMinutes?: number;
}): RenderedEmail {
  const minutes = input.expiresInMinutes ?? 30;
  return build('Confirm deleting your Wallecta account', {
    title: 'Confirm account deletion',
    preheader: 'Use this link to confirm',
    paragraphs: [
      greeting(input.firstName),
      'We received a request to delete your Wallecta account. Deleting it removes your access for good.',
      `The link works for ${minutes} minutes.`,
    ],
    button: { label: 'Confirm deletion', url: input.url },
    footerNote:
      'If you did not ask to delete your account, ignore this email. Nothing will change.',
  });
}

export type SupportTicketEmailStatus = 'IN_PROGRESS' | 'RESOLVED' | 'REJECTED';

const TICKET_COPY: Record<
  SupportTicketEmailStatus,
  { subject: string; title: string; line: string }
> = {
  IN_PROGRESS: {
    subject: 'We are working on your Wallecta support request',
    title: 'Support request in progress',
    line: 'A member of our team picked up your support request.',
  },
  RESOLVED: {
    subject: 'Your Wallecta support request is resolved',
    title: 'Support request resolved',
    line: 'Your support request was resolved. Open the app to read our response.',
  },
  REJECTED: {
    subject: 'An update on your Wallecta support request',
    title: 'Support request closed',
    line: 'We could not approve your support request. Open the app to read why.',
  },
};

export function renderSupportTicketEmail(input: {
  firstName: string;
  status: SupportTicketEmailStatus;
  reference?: string;
}): RenderedEmail {
  const copy = TICKET_COPY[input.status];
  return build(copy.subject, {
    title: copy.title,
    preheader: copy.title,
    paragraphs: present([
      greeting(input.firstName),
      copy.line,
      input.reference ? `Request: ${input.reference}` : undefined,
    ]),
  });
}

/** For any notification type without its own template: the title and body, nothing else. */
export function renderGenericEmail(input: {
  firstName: string;
  title: string;
  body: string;
}): RenderedEmail {
  return build(input.title, {
    title: input.title,
    preheader: input.body.slice(0, 90),
    paragraphs: [greeting(input.firstName), input.body],
  });
}
