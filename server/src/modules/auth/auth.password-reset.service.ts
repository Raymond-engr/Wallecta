import { AppError } from '../../common/errors';
import { assertOtp } from '../../common/utils/otp';
import { prisma } from '../../config/prisma';
import { forgetDevices, rememberDevice } from './auth.devices';
import { queueSecurityAlert, sendOtpEmail } from './auth.mail';
import { hashSecret } from './auth.password';
import { revokeAllSessions } from './auth.sessions';

/** Always succeeds from the caller's side: the answer never says whether the email has an account. */
export async function requestPasswordReset(email: string): Promise<void> {
  const user = await prisma.user.findUnique({
    where: { email },
    select: {
      id: true,
      email: true,
      firstName: true,
      isReviewSandbox: true,
      deletedAt: true,
    },
  });
  if (!user || user.deletedAt) return;
  await sendOtpEmail(user, 'PASSWORD_RESET');
}

/**
 * The code proves the person controls the mailbox, which is the same proof the signup code gives,
 * so a reset also verifies an address that was still unverified. Every session ends and no device
 * stays trusted, except the one that just did the reset.
 */
export async function resetPassword(
  input: { email: string; otp: string; newPassword: string },
  deviceId: string | undefined
): Promise<void> {
  const user = await prisma.user.findUnique({
    where: { email: input.email },
    select: { id: true, deletedAt: true, emailVerifiedAt: true },
  });
  if (!user || user.deletedAt) throw new AppError('OTP_INVALID');
  await assertOtp(user.id, 'PASSWORD_RESET', input.otp);

  await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash: await hashSecret(input.newPassword),
      ...(user.emailVerifiedAt === null && { emailVerifiedAt: new Date() }),
    },
  });
  await revokeAllSessions(user.id);
  await forgetDevices(user.id);
  if (deviceId) await rememberDevice(user.id, deviceId);
  await queueSecurityAlert(
    user.id,
    'PASSWORD_CHANGED',
    'Your password was changed',
    'The password on your Wallecta account was just changed and you were signed out everywhere. If this was not you, reset it again and contact support.'
  );
}
