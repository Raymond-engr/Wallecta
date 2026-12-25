import { z } from "zod";
import { emptyData, retryAfter } from "./common";
import { defineEndpoint, type HeaderSpec } from "./define";

/* ---------- shared field rules (mirror server/src/modules/auth/auth.schema.ts) ---------- */

const NIGERIAN_NATIONAL = /^[789][01]\d{8}$/;

/** Accepts 0803..., 803..., 234803... and +234803.... The server stores E.164 (+234803...). */
export const phoneField = z
  .string()
  .trim()
  .refine((raw) => {
    const digits = raw.replace(/[\s\-().]/g, "");
    if (/[^\d+]/.test(digits)) return false;
    return NIGERIAN_NATIONAL.test(digits.replace(/^\+?234/, "").replace(/^0/, ""));
  }, "Enter a valid Nigerian mobile number");

export const nameField = z
  .string()
  .trim()
  .min(1, "Required")
  .max(50, "Use at most 50 characters")
  .regex(/^[\p{L}\p{M}][\p{L}\p{M}' .-]*$/u, "Use letters only");

export const usernameField = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9]{3,20}$/, "Use 3 to 20 lowercase letters and numbers");

export const emailField = z.email().trim().toLowerCase().max(254);
export const passwordField = z.string().min(8, "Use at least 8 characters").max(128, "Use at most 128 characters");
/** One-time email codes are 6 digits. */
export const otpField = z.string().regex(/^\d{6}$/, "Enter the 6-digit code");
/** The transaction PIN is 4 digits (decision D-27). */
export const pinField = z.string().regex(/^\d{4}$/, "The PIN is 4 digits");
export const referralCodeField = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9]{6,12}$/, "This referral code is not valid");

export const userRole = z.enum(["USER", "SUPER_ADMIN", "FINANCE_OPS", "KYC_SUPPORT"]);
export const kycTier = z.union([z.literal(0), z.literal(1), z.literal(2)]);

/* ---------- shapes ---------- */

export const authUser = z.object({
  id: z.uuid(),
  firstName: z.string(),
  lastName: z.string(),
  username: z.string(),
  email: z.string(),
  phone: z.string(),
  role: userRole,
  kycTier,
  referralCode: z.string(),
  hasPin: z.boolean(),
});
export type AuthUser = z.infer<typeof authUser>;

/** Web: the refresh token travels in the HttpOnly cookie `wallecta_refresh`, so `refreshToken` is absent. Mobile only: it is in the body. */
export const tokens = z.object({
  accessToken: z.string(),
  tokenType: z.literal("Bearer"),
  expiresIn: z.literal(900),
  refreshToken: z.string().optional(),
});
export const tokensWithUser = tokens.extend({ user: authUser });

/* ---------- headers ---------- */

const deviceIdHeader = (required: boolean): HeaderSpec => ({
  name: "x-device-id",
  required,
  description:
    "8 to 128 characters from A-Za-z0-9._-. Create it once per browser or phone, store it, and send it every time.",
});
const surfaceHeader: HeaderSpec = {
  name: "x-app-surface",
  required: false,
  description: "`mobile` for the app. Anything else (or nothing) means web. Web gets the refresh token as a cookie.",
};
const otpHeader: HeaderSpec = {
  name: "x-otp-code",
  required: false,
  description: "The 6-digit code from the email, sent only when answering an `OTP_REQUIRED` response.",
};

const sampleUser: z.infer<typeof authUser> = {
  id: "0194f2d8-6c1a-7b2e-9a31-5d0c8e4f7a10",
  firstName: "Ngozi",
  lastName: "Eze",
  username: "ngozi",
  email: "ngozi.eze@example.com",
  phone: "+2348031234567",
  role: "USER",
  kycTier: 1,
  referralCode: "NGZ7K2QX",
  hasPin: true,
};
const sampleTokens = { accessToken: "eyJhbGciOi...example", tokenType: "Bearer", expiresIn: 900 } as const;

/* ---------- endpoints ---------- */

export const register = defineEndpoint({
  id: "auth.register",
  method: "POST",
  path: "/auth/register",
  auth: "none",
  summary: "Create an account. No tokens yet: the user must verify the email first.",
  body: z.object({
    firstName: nameField,
    lastName: nameField,
    username: usernameField,
    phone: phoneField,
    email: emailField,
    password: passwordField,
    referralCode: referralCodeField.optional(),
  }),
  successStatus: 201,
  data: z.object({ email: z.string(), emailVerificationRequired: z.literal(true), otpSent: z.boolean(), retryAfterSeconds: z.literal(60) }),
  errors: ["VALIDATION_ERROR", "CONFLICT", "RATE_LIMITED"],
  notes: [
    "`otpSent: false` means the mail server refused the message: show a Resend button.",
    "`CONFLICT` lists each taken field in `error.details` (`email`, `username`, `phone`).",
    "An unknown `referralCode` is a `VALIDATION_ERROR` on that field.",
    "The password has only a length rule (8 to 128).",
  ],
  example: {
    body: { firstName: "Ngozi", lastName: "Eze", username: "ngozi", phone: "0803 123 4567", email: "ngozi.eze@example.com", password: "a-long-passphrase" },
    data: { email: "ngozi.eze@example.com", emailVerificationRequired: true, otpSent: true, retryAfterSeconds: 60 },
    message: "Account created. Check your email for the code",
  },
});

export const verifyEmail = defineEndpoint({
  id: "auth.verifyEmail",
  method: "POST",
  path: "/auth/verify-email",
  auth: "none",
  summary: "Confirm the email with the 6-digit code. Signs the user in.",
  headers: [deviceIdHeader(false), surfaceHeader],
  body: z.object({ email: emailField, otp: otpField }),
  successStatus: 200,
  data: tokensWithUser,
  errors: ["OTP_INVALID", "ACCOUNT_SUSPENDED", "VALIDATION_ERROR", "RATE_LIMITED"],
  notes: [
    "`OTP_INVALID` is one answer for a wrong, expired, used-up or unknown code. For a wrong code `error.data.remainingAttempts` may be present.",
    "Send `x-device-id` here and the device is remembered, so the first login does not ask for another code.",
  ],
  example: { body: { email: "ngozi.eze@example.com", otp: "482913" }, data: { ...sampleTokens, user: sampleUser }, message: "Email verified" },
});

export const resendOtp = defineEndpoint({
  id: "auth.resendOtp",
  method: "POST",
  path: "/auth/resend-otp",
  auth: "none",
  summary: "Send the email code again.",
  body: z.object({ email: emailField }),
  successStatus: 200,
  data: retryAfter,
  errors: ["VALIDATION_ERROR", "RATE_LIMITED"],
  notes: ["Always answers success for any email, so nobody can test which emails exist. The page owns the 60 second timer: `retryAfterSeconds` is always 60."],
  example: { body: { email: "ngozi.eze@example.com" }, data: { retryAfterSeconds: 60 }, message: "If the account exists, a code was sent" },
});

export const login = defineEndpoint({
  id: "auth.login",
  method: "POST",
  path: "/auth/login",
  auth: "none",
  summary: "Sign in with email and password.",
  headers: [deviceIdHeader(true), surfaceHeader, otpHeader],
  body: z.object({ email: emailField, password: z.string().min(1, "Required").max(256) }),
  successStatus: 200,
  data: tokensWithUser,
  errors: ["UNAUTHORIZED", "ACCOUNT_SUSPENDED", "EMAIL_NOT_VERIFIED", "OTP_REQUIRED", "OTP_INVALID", "VALIDATION_ERROR", "RATE_LIMITED"],
  notes: [
    "`UNAUTHORIZED` is the same answer for a wrong password and an unknown email.",
    "`EMAIL_NOT_VERIFIED`: a fresh code was emailed. Send the user to the verify page.",
    "`OTP_REQUIRED` with `error.data.reason = \"NEW_DEVICE\"`: a code was emailed. Show the code box, then call login again with the same body plus the `x-otp-code` header.",
    "A missing or malformed `x-device-id` is a `VALIDATION_ERROR`. Review (demo) accounts are exempt.",
    "Use `credentials: \"include\"` so the browser keeps the refresh cookie.",
  ],
  example: { body: { email: "ngozi.eze@example.com", password: "a-long-passphrase" }, data: { ...sampleTokens, user: sampleUser }, message: "Signed in" },
});

export const refresh = defineEndpoint({
  id: "auth.refresh",
  method: "POST",
  path: "/auth/refresh",
  auth: "none",
  summary: "Get a new access token. Rotates the refresh token.",
  headers: [surfaceHeader],
  body: z.object({ refreshToken: z.string().min(20).max(200).optional() }),
  successStatus: 200,
  data: tokens,
  errors: ["UNAUTHORIZED", "ACCOUNT_SUSPENDED", "RATE_LIMITED"],
  notes: [
    "Web: send no body; the HttpOnly cookie is used (send `credentials: \"include\"`). Mobile (`x-app-surface: mobile`): send `{ refreshToken }` in the body.",
    "Several requests that refresh at once are safe (30 second grace window). Share one in-flight refresh anyway.",
    "On `UNAUTHORIZED`, the session is gone: clear local state and go to login.",
    "The response has no `user`; keep the one from login or call `GET /users/me`.",
  ],
  example: { data: sampleTokens, message: "Token refreshed" },
});

export const logout = defineEndpoint({
  id: "auth.logout",
  method: "POST",
  path: "/auth/logout",
  auth: "none",
  summary: "End the session. Works with an expired access token.",
  headers: [surfaceHeader],
  body: z.object({ refreshToken: z.string().min(20).max(200).optional() }),
  successStatus: 200,
  data: emptyData,
  errors: ["RATE_LIMITED"],
  notes: ["Always answers 200, even with no token. Call `DELETE /users/push-token` first on a phone."],
  example: { data: {}, message: "Signed out" },
});

export const forgotPassword = defineEndpoint({
  id: "auth.forgotPassword",
  method: "POST",
  path: "/auth/forgot-password",
  auth: "none",
  summary: "Email a password reset code.",
  body: z.object({ email: emailField }),
  successStatus: 200,
  data: retryAfter,
  errors: ["VALIDATION_ERROR", "RATE_LIMITED"],
  notes: ["Always answers success for any email."],
  example: { body: { email: "ngozi.eze@example.com" }, data: { retryAfterSeconds: 60 }, message: "If the account exists, a code was sent" },
});

export const resetPassword = defineEndpoint({
  id: "auth.resetPassword",
  method: "POST",
  path: "/auth/reset-password",
  auth: "none",
  summary: "Set a new password with the emailed code. Ends every session.",
  headers: [deviceIdHeader(false)],
  body: z.object({ email: emailField, otp: otpField, newPassword: passwordField }),
  successStatus: 200,
  data: emptyData,
  errors: ["OTP_INVALID", "VALIDATION_ERROR", "RATE_LIMITED"],
  notes: ["The user must sign in again afterwards. `OTP_INVALID` also covers an unknown email."],
  example: { body: { email: "ngozi.eze@example.com", otp: "482913", newPassword: "a-new-long-passphrase" }, data: {}, message: "Password updated. Sign in again" },
});

export const setPin = defineEndpoint({
  id: "auth.setPin",
  method: "POST",
  path: "/auth/pin",
  auth: "access-token",
  summary: "Create the 4-digit transaction PIN (once, after the email is verified).",
  body: z.object({ pin: pinField }),
  successStatus: 201,
  data: z.object({ hasPin: z.literal(true) }),
  errors: ["UNAUTHORIZED", "EMAIL_NOT_VERIFIED", "CONFLICT", "VALIDATION_ERROR", "RATE_LIMITED"],
  notes: ["`CONFLICT` means a PIN already exists: use the change flow."],
  example: { body: { pin: "4821" }, data: { hasPin: true }, message: "PIN created" },
});

export const changePin = defineEndpoint({
  id: "auth.changePin",
  method: "PATCH",
  path: "/auth/pin",
  auth: "access-token",
  summary: "Change the PIN, or recover a locked one.",
  headers: [{ name: "x-transaction-pin", required: false, description: "The current PIN. Send it, or send `password` and `otp` in the body instead." }],
  body: z.object({ newPin: pinField, password: z.string().max(256).optional(), otp: otpField.optional() }),
  successStatus: 200,
  data: z.object({ hasPin: z.literal(true) }),
  errors: ["PIN_REQUIRED", "INVALID_PIN", "PIN_LOCKED", "FORBIDDEN", "OTP_INVALID", "VALIDATION_ERROR", "UNAUTHORIZED", "RATE_LIMITED"],
  notes: [
    "Way 1: the old PIN in the `x-transaction-pin` header. Way 2 (forgot or locked): the account `password` and an `otp` from `POST /auth/pin/otp` in the body.",
    "`PIN_REQUIRED` here means no PIN exists yet. `FORBIDDEN` means the password was wrong. Sending neither way is a `VALIDATION_ERROR`.",
  ],
  example: { body: { newPin: "7359" }, data: { hasPin: true }, message: "PIN changed" },
});

export const requestPinOtp = defineEndpoint({
  id: "auth.requestPinOtp",
  method: "POST",
  path: "/auth/pin/otp",
  auth: "access-token",
  summary: "Email a code for the forgot-PIN flow.",
  successStatus: 200,
  data: retryAfter,
  errors: ["UNAUTHORIZED", "RATE_LIMITED"],
  example: { data: { retryAfterSeconds: 60 }, message: "A code was sent to your email" },
});

export const authEndpoints = {
  register, verifyEmail, resendOtp, login, refresh, logout, forgotPassword, resetPassword, setPin, changePin, requestPinOtp,
} as const;

