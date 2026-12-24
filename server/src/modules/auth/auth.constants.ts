import type { OtpPurpose } from '../../common/utils/otp';

export const REFRESH_COOKIE = 'wallecta_refresh';
// The cookie is only sent to the auth routes, never to the rest of the API.
export const REFRESH_COOKIE_PATH = '/api/v1/auth';

export const OTP_VALID_MINUTES = 10;
export const OTP_RESEND_SECONDS = 60;

// OtpPurpose is frozen in common. The PIN recovery flow reuses PASSWORD_RESET; see the handoff, requests.
export const PIN_RECOVERY_PURPOSE: OtpPurpose = 'PASSWORD_RESET';
