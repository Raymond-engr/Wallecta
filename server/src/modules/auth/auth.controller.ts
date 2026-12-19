import type { Request, Response } from 'express';
import { AppError } from '../../common/errors';
import { getValidated } from '../../common/middleware';
import { verifyAccessToken } from '../../common/utils/jwt';
import { sendSuccess } from '../../common/utils/response';
import { OTP_RESEND_SECONDS } from './auth.constants';
import {
  requestPasswordReset,
  resetPassword,
} from './auth.password-reset.service';
import { changePin, requestPinCode, setPin } from './auth.pin.service';
import {
  changePinSchemas,
  emailOnlySchemas,
  loginSchemas,
  otpCodeSchema,
  refreshSchemas,
  registerSchemas,
  resetPasswordSchemas,
  setPinSchemas,
  verifyEmailSchemas,
} from './auth.schema';
import {
  login,
  refresh,
  register,
  resendVerification,
  verifyEmail,
} from './auth.service';
import { revokeSession, sessionOfRefreshToken } from './auth.sessions';
import {
  clearRefreshCookie,
  presentedRefreshToken,
  readDeviceId,
  surfaceOf,
  writeTokens,
} from './auth.tokens';

const GENERIC_SENT = 'If that email can be used, we sent a code to it';

export async function registerController(req: Request, res: Response) {
  const { body } = getValidated(req, registerSchemas);
  const result = await register(body);
  sendSuccess(res, {
    status: 201,
    message: 'Account created. Check your email for the code',
    data: {
      email: result.email,
      emailVerificationRequired: true,
      otpSent: result.otpSent,
      retryAfterSeconds: OTP_RESEND_SECONDS,
    },
  });
}

export async function verifyEmailController(req: Request, res: Response) {
  const { body } = getValidated(req, verifyEmailSchemas);
  const { pair, user } = await verifyEmail(body.email, body.otp, {
    surface: surfaceOf(req),
    deviceId: readDeviceId(req),
  });
  sendSuccess(res, {
    message: 'Email verified',
    data: { ...writeTokens(req, res, pair), user },
  });
}

export async function resendOtpController(req: Request, res: Response) {
  const { body } = getValidated(req, emailOnlySchemas);
  await resendVerification(body.email);
  sendSuccess(res, {
    message: GENERIC_SENT,
    data: { retryAfterSeconds: OTP_RESEND_SECONDS },
  });
}

export async function loginController(req: Request, res: Response) {
  const { body } = getValidated(req, loginSchemas);
  const rawOtp = req.header('x-otp-code');
  const otp =
    rawOtp === undefined ? undefined : otpCodeSchema.safeParse(rawOtp).data;
  if (rawOtp !== undefined && otp === undefined)
    throw new AppError('OTP_INVALID', 'Enter the 6-digit code');
  const { pair, user } = await login(body, {
    surface: surfaceOf(req),
    deviceId: readDeviceId(req),
    otp,
  });
  sendSuccess(res, {
    message: 'Signed in',
    data: { ...writeTokens(req, res, pair), user },
  });
}

export async function refreshController(req: Request, res: Response) {
  const { body } = getValidated(req, refreshSchemas);
  const presented = presentedRefreshToken(req, body.refreshToken);
  if (!presented)
    throw new AppError(
      'UNAUTHORIZED',
      'Your session has expired. Sign in again'
    );
  try {
    const pair = await refresh(presented);
    sendSuccess(res, {
      message: 'Session refreshed',
      data: writeTokens(req, res, pair),
    });
  } catch (error) {
    // A dead token must not stay in the browser, or every page load would try it again.
    clearRefreshCookie(res);
    throw error;
  }
}

/**
 * Not behind requireAuth: a person whose access token has expired still has to be able to leave.
 * Possession of either a valid access token or the refresh token is the proof.
 */
export async function logoutController(req: Request, res: Response) {
  const { body } = getValidated(req, refreshSchemas);
  const header = req.headers.authorization;
  let sessionId: string | null = null;
  if (header?.startsWith('Bearer ')) {
    try {
      sessionId = verifyAccessToken(header.slice(7).trim()).sid;
    } catch {
      // Expired or forged: fall back to the refresh token.
    }
  }
  const presented = presentedRefreshToken(req, body.refreshToken);
  if (!sessionId && presented)
    sessionId = await sessionOfRefreshToken(presented);
  if (sessionId) await revokeSession(sessionId);
  clearRefreshCookie(res);
  sendSuccess(res, { message: 'Signed out' });
}

export async function forgotPasswordController(req: Request, res: Response) {
  const { body } = getValidated(req, emailOnlySchemas);
  await requestPasswordReset(body.email);
  sendSuccess(res, {
    message: GENERIC_SENT,
    data: { retryAfterSeconds: OTP_RESEND_SECONDS },
  });
}

export async function resetPasswordController(req: Request, res: Response) {
  const { body } = getValidated(req, resetPasswordSchemas);
  await resetPassword(body, readDeviceId(req));
  clearRefreshCookie(res);
  sendSuccess(res, { message: 'Password changed. Sign in with the new one' });
}

export async function setPinController(req: Request, res: Response) {
  const { body } = getValidated(req, setPinSchemas);
  await setPin(req.auth!.userId, body.pin);
  sendSuccess(res, { status: 201, message: 'PIN set', data: { hasPin: true } });
}

export async function changePinController(req: Request, res: Response) {
  const { body } = getValidated(req, changePinSchemas);
  // `requirePin` ran only if the old PIN header was sent.
  await changePin(
    req.auth!.userId,
    body,
    req.header('x-transaction-pin') !== undefined
  );
  sendSuccess(res, { message: 'PIN changed', data: { hasPin: true } });
}

export async function pinCodeController(req: Request, res: Response) {
  const result = await requestPinCode(req.auth!.userId);
  sendSuccess(res, { message: 'We emailed you a code', data: result });
}
