import { z } from "zod";

/** Every error code the API can return (server: `src/common/errors/codes.ts`). */
export const ERROR_CODES = [
  "VALIDATION_ERROR",
  "IDEMPOTENCY_KEY_REQUIRED",
  "OTP_INVALID",
  "ACTIVE_BALANCE_EXISTS",
  "UNAUTHORIZED",
  "INSUFFICIENT_FUNDS",
  "FORBIDDEN",
  "ACCOUNT_SUSPENDED",
  "EMAIL_NOT_VERIFIED",
  "PIN_REQUIRED",
  "INVALID_PIN",
  "PIN_LOCKED",
  "OTP_REQUIRED",
  "KYC_TIER_REQUIRED",
  "LIMIT_EXCEEDED",
  "SURFACE_RESTRICTED",
  "NOT_FOUND",
  "CONFLICT",
  "DUPLICATE_IDEMPOTENCY",
  "IDEMPOTENCY_KEY_REUSED",
  "PROVIDER_REJECTED",
  "RATE_LIMITED",
  "INTERNAL_ERROR",
  "PROVIDER_UNAVAILABLE",
  "FEATURE_DISABLED",
] as const;
export type ErrorCode = (typeof ERROR_CODES)[number];

/** HTTP status of each error code. */
export const ERROR_STATUS: Record<ErrorCode, number> = {
  VALIDATION_ERROR: 400,
  IDEMPOTENCY_KEY_REQUIRED: 400,
  OTP_INVALID: 400,
  ACTIVE_BALANCE_EXISTS: 400,
  UNAUTHORIZED: 401,
  INSUFFICIENT_FUNDS: 402,
  FORBIDDEN: 403,
  ACCOUNT_SUSPENDED: 403,
  EMAIL_NOT_VERIFIED: 403,
  PIN_REQUIRED: 403,
  INVALID_PIN: 403,
  PIN_LOCKED: 403,
  OTP_REQUIRED: 403,
  KYC_TIER_REQUIRED: 403,
  LIMIT_EXCEEDED: 403,
  SURFACE_RESTRICTED: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  DUPLICATE_IDEMPOTENCY: 409,
  IDEMPOTENCY_KEY_REUSED: 409,
  PROVIDER_REJECTED: 422,
  RATE_LIMITED: 429,
  INTERNAL_ERROR: 500,
  PROVIDER_UNAVAILABLE: 502,
  FEATURE_DISABLED: 503,
};

/** Headers the API reads. Names are lowercase on the wire. */
export const HEADERS = {
  deviceId: "x-device-id",
  appSurface: "x-app-surface",
  otpCode: "x-otp-code",
  transactionPin: "x-transaction-pin",
  idempotencyKey: "idempotency-key",
} as const;

export const apiMeta = z.object({
  page: z.number().int(),
  limit: z.number().int(),
  total: z.number().int(),
  totalPages: z.number().int(),
});
export type ApiMeta = z.infer<typeof apiMeta>;

export const fieldError = z.object({ field: z.string(), message: z.string() });

export const apiFailure = z.object({
  success: z.literal(false),
  message: z.string(),
  error: z.object({
    code: z.enum(ERROR_CODES),
    details: z.array(fieldError).optional(),
    /** Extra facts for some codes, for example `{ remainingAttempts: 3 }` or `{ reason: "NEW_DEVICE" }`. */
    data: z.record(z.string(), z.unknown()).optional(),
  }),
});
export type ApiFailure = z.infer<typeof apiFailure>;

export function successEnvelope<D extends z.ZodType>(data: D) {
  return z.object({
    success: z.literal(true),
    message: z.string(),
    data,
    meta: apiMeta.optional(),
  });
}

/** Money is always a decimal string with two decimals: "1500.00". Never do arithmetic on it. */
export const moneyString = z.string().regex(/^\d+\.\d{2}$/, "Amount must look like 1500.00");

export const isoDateTime = z.iso.datetime();
export const isoDate = z.iso.date();

/** The "empty" success body, for routes that only confirm. */
export const emptyData = z.object({});

export const retryAfter = z.object({ retryAfterSeconds: z.literal(60) });
