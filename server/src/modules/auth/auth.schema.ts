import { z } from 'zod';
import { phoneSchema } from '../../common/utils/phone';
import { isReservedUsername } from '../../common/utils/reserved-usernames';

// Email, username and referral code are normalised here, so every later step works on one spelling.
export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(254)
  .pipe(z.email('Enter a valid email address'));

export const nameSchema = z
  .string()
  .trim()
  .min(1, 'Required')
  .max(50, 'Use at most 50 characters')
  .regex(/^[\p{L}\p{M}][\p{L}\p{M}' .-]*$/u, 'Use letters only');

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9]{3,20}$/, 'Use 3 to 20 lowercase letters and numbers')
  .refine(
    (value) => !isReservedUsername(value),
    'This username is not available'
  );

// Length limits only: the product has not set a complexity rule (see the handoff, open questions).
export const newPasswordSchema = z
  .string()
  .min(8, 'Use at least 8 characters')
  .max(128, 'Use at most 128 characters');

export const otpCodeSchema = z
  .string()
  .regex(/^\d{6}$/, 'Enter the 6-digit code');
export const pinSchema = z.string().regex(/^\d{4}$/, 'The PIN is 4 digits');

export const registerSchemas = {
  body: z.object({
    firstName: nameSchema,
    lastName: nameSchema,
    username: usernameSchema,
    phone: phoneSchema,
    email: emailSchema,
    password: newPasswordSchema,
    referralCode: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z0-9]{6,12}$/, 'This referral code is not valid')
      .optional(),
  }),
};

export const verifyEmailSchemas = {
  body: z.object({ email: emailSchema, otp: otpCodeSchema }),
};

export const emailOnlySchemas = { body: z.object({ email: emailSchema }) };

export const loginSchemas = {
  body: z.object({
    email: emailSchema,
    // No policy here: a login screen must not reveal the rules.
    password: z.string().min(1, 'Required').max(256),
  }),
};

// The refresh token comes from the cookie (web) or this body field (mobile).
export const refreshSchemas = {
  body: z.object({ refreshToken: z.string().min(20).max(200).optional() }),
};

export const resetPasswordSchemas = {
  body: z.object({
    email: emailSchema,
    otp: otpCodeSchema,
    newPassword: newPasswordSchema,
  }),
};

export const setPinSchemas = { body: z.object({ pin: pinSchema }) };

// Either the old PIN in `x-transaction-pin`, or `password` plus `otp` here.
export const changePinSchemas = {
  body: z.object({
    newPin: pinSchema,
    password: z.string().min(1).max(256).optional(),
    otp: otpCodeSchema.optional(),
  }),
};

export const deviceIdSchema = z
  .string()
  .regex(
    /^[A-Za-z0-9._-]{8,128}$/,
    'Use 8 to 128 letters, numbers, dots, dashes or underscores'
  );

export type RegisterInput = z.output<typeof registerSchemas.body>;
