/**
 * Every error code the API can return (CONTRACTS section 5). The status is
 * fixed per code so a client can rely on it. Add a code here only with the
 * owner's approval: the frontend maps these by name.
 */
export const ERROR_CODES = {
  VALIDATION_ERROR: { status: 400, message: 'Validation failed' },
  IDEMPOTENCY_KEY_REQUIRED: {
    status: 400,
    message: 'An Idempotency-Key header is required',
  },
  OTP_INVALID: { status: 400, message: 'The code is invalid or has expired' },
  ACTIVE_BALANCE_EXISTS: {
    status: 400,
    message: 'The account still holds a balance',
  },
  UNAUTHORIZED: { status: 401, message: 'Authentication is required' },
  INSUFFICIENT_FUNDS: { status: 402, message: 'Insufficient wallet balance' },
  FORBIDDEN: { status: 403, message: 'You are not allowed to do this' },
  ACCOUNT_SUSPENDED: { status: 403, message: 'This account is suspended' },
  EMAIL_NOT_VERIFIED: {
    status: 403,
    message: 'Verify your email address first',
  },
  PIN_REQUIRED: { status: 403, message: 'A transaction PIN is required' },
  INVALID_PIN: { status: 403, message: 'The transaction PIN is incorrect' },
  PIN_LOCKED: { status: 403, message: 'PIN entry is locked. Try again later' },
  OTP_REQUIRED: { status: 403, message: 'A one-time code is required' },
  KYC_TIER_REQUIRED: {
    status: 403,
    message: 'A higher verification tier is required',
  },
  LIMIT_EXCEEDED: { status: 403, message: 'This would exceed your limit' },
  SURFACE_RESTRICTED: {
    status: 403,
    message: 'This feature is not available on this app',
  },
  NOT_FOUND: { status: 404, message: 'Not found' },
  CONFLICT: { status: 409, message: 'This conflicts with an existing record' },
  DUPLICATE_IDEMPOTENCY: {
    status: 409,
    message: 'A request with this Idempotency-Key is still running',
  },
  IDEMPOTENCY_KEY_REUSED: {
    status: 409,
    message: 'This Idempotency-Key was used for a different request',
  },
  PROVIDER_REJECTED: {
    status: 422,
    message: 'The provider rejected the request',
  },
  RATE_LIMITED: {
    status: 429,
    message: 'Too many requests. Try again shortly',
  },
  INTERNAL_ERROR: { status: 500, message: 'Something went wrong' },
  PROVIDER_UNAVAILABLE: {
    status: 502,
    message: 'The provider is unavailable. Nothing was charged',
  },
  FEATURE_DISABLED: { status: 503, message: 'This feature is not enabled' },
} as const satisfies Record<string, { status: number; message: string }>;

export type ErrorCode = keyof typeof ERROR_CODES;
