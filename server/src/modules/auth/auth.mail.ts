import { AppError, isAppError } from '../../common/errors';
import { issueOtp, type OtpPurpose } from '../../common/utils/otp';
import { logger } from '../../config/logger';
import { getEmailProvider } from '../../providers';
import { enqueueNotification } from '../../queues';
import { renderEmail, renderOtpEmail } from '../../templates';
import { OTP_VALID_MINUTES } from './auth.constants';

export type OtpRecipient = {
  id: string;
  email: string;
  firstName: string;
  isReviewSandbox: boolean;
};

/**
 * OtpPurpose is frozen in common, so two flows borrow a purpose and its Redis keys. Their emails
 * must not borrow the wording ("reset your password" on a PIN change would mislead), so they get
 * their own copy here. When PIN_RESET and PHONE_CHANGE exist, this goes and `renderOtpEmail`
 * covers every flow (handoff, requests).
 */
export type OtpFlow = 'PIN_RECOVERY' | 'PHONE_CHANGE';

const FLOW_COPY: Record<
  OtpFlow,
  { subject: string; title: string; intro: string }
> = {
  PIN_RECOVERY: {
    subject: 'Change your Wallecta transaction PIN',
    title: 'Change your transaction PIN',
    intro:
      'Use this code to choose a new transaction PIN for your Wallecta account.',
  },
  PHONE_CHANGE: {
    subject: 'Confirm your new Wallecta phone number',
    title: 'Confirm your new phone number',
    intro:
      'Use this code to confirm the new phone number you added to your Wallecta account.',
  },
};

function renderFlowEmail(flow: OtpFlow, firstName: string, code: string) {
  const copy = FLOW_COPY[flow];
  return {
    subject: copy.subject,
    ...renderEmail({
      title: copy.title,
      preheader: `Your code expires in ${OTP_VALID_MINUTES} minutes`,
      paragraphs: [
        `Hi ${firstName},`,
        copy.intro,
        `The code expires in ${OTP_VALID_MINUTES} minutes. Wallecta will never ask you for it by phone, chat or email.`,
      ],
      code,
      footerNote:
        'If you did not ask for this code, ignore this email and do not share the code with anyone.',
    }),
  };
}

/**
 * Issues a 6-digit code and emails it. Returns false when nothing was sent: a code went out less
 * than 60 seconds ago (the old one still works) or the mail server refused. Callers that must not
 * reveal whether an account exists rely on this never throwing for those two cases.
 */
export async function sendOtpEmail(
  user: OtpRecipient,
  purpose: OtpPurpose,
  flow?: OtpFlow
): Promise<boolean> {
  let code: string;
  try {
    code = await issueOtp(user.id, purpose);
  } catch (error) {
    if (isAppError(error) && error.code === 'RATE_LIMITED') return false;
    throw error;
  }
  const { subject, html, text } = flow
    ? renderFlowEmail(flow, user.firstName, code)
    : renderOtpEmail({
        purpose,
        firstName: user.firstName,
        code,
        expiresInMinutes: OTP_VALID_MINUTES,
      });
  try {
    await getEmailProvider({ sandbox: user.isReviewSandbox }).send({
      to: user.email,
      subject,
      html,
      text,
    });
    return true;
  } catch (error) {
    logger.error('Could not send a verification code', {
      userId: user.id,
      purpose,
      message: error instanceof AppError ? error.code : 'unknown',
    });
    return false;
  }
}

/**
 * Tells the user by email and in the app that a security setting changed. Best effort: the change
 * has already happened, so a queue problem is logged and never fails the request. The
 * notifications module sends it; nothing secret goes in the job.
 */
export async function queueSecurityAlert(
  userId: string,
  type: 'PASSWORD_CHANGED' | 'PIN_CHANGED' | 'PHONE_CHANGED',
  title: string,
  body: string
): Promise<void> {
  try {
    await enqueueNotification({
      userId,
      type,
      title,
      body,
      channels: ['email', 'in_app'],
    });
  } catch (error) {
    logger.error('Could not queue a security alert', {
      userId,
      type,
      message: error instanceof Error ? error.message : 'unknown',
    });
  }
}
