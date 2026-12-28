import {
  Router,
  type NextFunction,
  type Request,
  type Response,
} from 'express';
import {
  rateLimit,
  requireAuth,
  requirePin,
  validate,
} from '../../common/middleware';
import {
  changePinController,
  forgotPasswordController,
  loginController,
  logoutController,
  pinCodeController,
  refreshController,
  registerController,
  resendOtpController,
  resetPasswordController,
  setPinController,
  verifyEmailController,
} from './auth.controller';
import {
  changePinSchemas,
  emailOnlySchemas,
  loginSchemas,
  refreshSchemas,
  registerSchemas,
  resetPasswordSchemas,
  setPinSchemas,
  verifyEmailSchemas,
} from './auth.schema';

export const authRouter = Router();

// Separate buckets (ARCHITECTURE section 11): a burst of refreshes must not lock anybody out of
// login, and the reverse. Every limit answers 429, never 401. Mobile networks share addresses, so
// the numbers are not tight; the per-account guards are the email-code attempts and PIN counters.
const FIFTEEN_MINUTES = 15 * 60;
const limits = {
  register: rateLimit({
    name: 'auth-register',
    limit: 10,
    windowSec: 60 * 60,
    by: 'ip',
  }),
  login: rateLimit({
    name: 'auth-login',
    limit: 10,
    windowSec: FIFTEEN_MINUTES,
    by: 'ip',
  }),
  refresh: rateLimit({
    name: 'auth-refresh',
    limit: 60,
    windowSec: FIFTEEN_MINUTES,
    by: 'ip',
  }),
  session: rateLimit({
    name: 'auth-session',
    limit: 30,
    windowSec: FIFTEEN_MINUTES,
    by: 'ip',
  }),
  otp: rateLimit({
    name: 'auth-otp',
    limit: 10,
    windowSec: FIFTEEN_MINUTES,
    by: 'ip',
  }),
  reset: rateLimit({
    name: 'auth-reset',
    limit: 10,
    windowSec: FIFTEEN_MINUTES,
    by: 'ip',
  }),
  pin: rateLimit({
    name: 'auth-pin',
    limit: 10,
    windowSec: FIFTEEN_MINUTES,
    by: 'user',
  }),
};

/** Checks the old PIN (counting tries and the lock) only when the caller chose that way in. */
async function oldPinWhenSent(req: Request, res: Response, next: NextFunction) {
  if (req.header('x-transaction-pin') === undefined) {
    next();
    return;
  }
  await requirePin(req, res, next);
}

authRouter.post(
  '/register',
  limits.register,
  validate(registerSchemas),
  registerController
);
authRouter.post(
  '/verify-email',
  limits.otp,
  validate(verifyEmailSchemas),
  verifyEmailController
);
authRouter.post(
  '/resend-otp',
  limits.otp,
  validate(emailOnlySchemas),
  resendOtpController
);
authRouter.post(
  '/login',
  limits.login,
  validate(loginSchemas),
  loginController
);
authRouter.post(
  '/refresh',
  limits.refresh,
  validate(refreshSchemas),
  refreshController
);
authRouter.post(
  '/logout',
  limits.session,
  validate(refreshSchemas),
  logoutController
);
authRouter.post(
  '/forgot-password',
  limits.otp,
  validate(emailOnlySchemas),
  forgotPasswordController
);
authRouter.post(
  '/reset-password',
  limits.reset,
  validate(resetPasswordSchemas),
  resetPasswordController
);

authRouter.post(
  '/pin',
  limits.pin,
  requireAuth,
  validate(setPinSchemas),
  setPinController
);
authRouter.post('/pin/otp', limits.pin, requireAuth, pinCodeController);
authRouter.patch(
  '/pin',
  limits.pin,
  requireAuth,
  validate(changePinSchemas),
  oldPinWhenSent,
  changePinController
);
