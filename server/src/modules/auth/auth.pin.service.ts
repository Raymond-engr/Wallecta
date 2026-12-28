import { AppError } from '../../common/errors';
import { assertOtp } from '../../common/utils/otp';
import { prisma } from '../../config/prisma';
import { OTP_RESEND_SECONDS, PIN_RECOVERY_PURPOSE } from './auth.constants';
import { queueSecurityAlert, sendOtpEmail } from './auth.mail';
import { hashSecret, verifySecret } from './auth.password';

/** Sets the PIN once. Changing it is `changePin`. */
export async function setPin(userId: string, pin: string): Promise<void> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { emailVerifiedAt: true, pinHash: true },
  });
  if (!user) throw new AppError('UNAUTHORIZED');
  if (!user.emailVerifiedAt) throw new AppError('EMAIL_NOT_VERIFIED');
  if (user.pinHash)
    throw new AppError('CONFLICT', 'A PIN is already set. Change it instead');

  // The condition makes two parallel requests safe: only one finds pinHash still empty.
  const { count } = await prisma.user.updateMany({
    where: { id: userId, pinHash: null },
    data: {
      pinHash: await hashSecret(pin),
      pinFailedAttempts: 0,
      pinLockedUntil: null,
    },
  });
  if (count === 0)
    throw new AppError('CONFLICT', 'A PIN is already set. Change it instead');
}

/**
 * Two ways in. With the old PIN, the `requirePin` middleware has already checked it (and counted
 * the tries and the lock), so `viaOldPin` is true. Without it, the person proves who they are
 * with the password and an emailed code: this is also how a locked PIN is recovered.
 */
export async function changePin(
  userId: string,
  input: { newPin: string; password?: string; otp?: string },
  viaOldPin: boolean
): Promise<void> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { pinHash: true, passwordHash: true },
  });
  if (!user) throw new AppError('UNAUTHORIZED');
  if (!user.pinHash)
    throw new AppError('PIN_REQUIRED', 'Set your transaction PIN first');

  if (!viaOldPin) {
    if (!input.password || !input.otp)
      throw new AppError(
        'VALIDATION_ERROR',
        'Send the old PIN, or your password and the emailed code',
        [
          { field: 'x-transaction-pin', message: 'Send the old PIN' },
          { field: 'password', message: 'Or send your password and the code' },
        ]
      );
    if (!(await verifySecret(user.passwordHash, input.password)))
      throw new AppError('FORBIDDEN', 'The password is incorrect');
    await assertOtp(userId, PIN_RECOVERY_PURPOSE, input.otp);
  }

  await prisma.user.update({
    where: { id: userId },
    data: {
      pinHash: await hashSecret(input.newPin),
      pinFailedAttempts: 0,
      pinLockedUntil: null,
    },
  });
  await queueSecurityAlert(
    userId,
    'PIN_CHANGED',
    'Your transaction PIN was changed',
    'The transaction PIN on your Wallecta account was just changed. If this was not you, reset your password and contact support.'
  );
}

/** The email code for the password-and-code route of `changePin`. */
export async function requestPinCode(
  userId: string
): Promise<{ retryAfterSeconds: number }> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, firstName: true, isReviewSandbox: true },
  });
  if (!user) throw new AppError('UNAUTHORIZED');
  await sendOtpEmail(user, PIN_RECOVERY_PURPOSE, 'PIN_RECOVERY');
  return { retryAfterSeconds: OTP_RESEND_SECONDS };
}
