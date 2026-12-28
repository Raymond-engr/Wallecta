# Task: identity (wave 1)

Area `identity`: the `auth` and `users` modules. Owns `src/modules/auth/**`, `src/modules/users/**`,
`prisma/schema/users.prisma`. The wallet module is built in parallel: call `createWallet(userId, tx)`
through its public stub and, in tests, replace it with a spy until wallet merges.

## auth

- **Register** `POST /auth/register`: `firstName`, `lastName`, `username` (lowercase letters and digits,
  3 to 20, not reserved: `isReservedUsername`), `phone` (`phoneSchema`), `email`, `password`
  (argon2id), optional `referralCode`. In one transaction create the user, the wallet
  (`createWallet`) and a unique `referralCode`. Send the 6-digit email OTP. Never reveal whether an
  email or phone already exists beyond what the unique constraint forces on the form.
- **Verify** `POST /auth/verify-email`, **resend** with a 60 s cooldown (`otp` helpers).
- **Login** `POST /auth/login`: email and password. Unverified email gives `EMAIL_NOT_VERIFIED` and
  a fresh OTP. Suspended or deleted gives `ACCOUNT_SUSPENDED`. A device id (`x-device-id`) not seen
  before requires an Email OTP. Too many tries give `429 RATE_LIMITED` with separate buckets for
  login and refresh, never `401`.
- **Tokens:** access JWT 15 minutes (`sub`, `role`, `sid`); refresh token 256-bit random, stored
  hashed in Redis, rotated on every use with a 30-second grace window; reuse after the window revokes the
  session. Web: `HttpOnly`, `Secure`, `SameSite=Lax` cookie scoped to the API host. Mobile
  (`X-App-Surface: mobile`): in the response body. Create `session:<sid>` in Redis; logout and password
  reset delete it.
- **Password reset** (OTP) revokes all sessions. **PIN:** `POST /auth/pin` sets a 4-digit PIN once the
  email is verified; `PATCH /auth/pin` changes it (old PIN, or password plus OTP).
- Alert the user by email when the PIN locks (the PIN middleware enqueues it).

## users

- `GET/PATCH /users/me` (name, phone change needs OTP, no email or username change in phase 1).
- `GET /users/lookup?query=` by `@username` or email: role `USER` only, not suspended, returns
  `username` and a display name (first name and last initial) so the sender can confirm. Rate-limited.
- Saved beneficiaries CRUD (`/users/beneficiaries`), the unique key is in the schema.
- `POST /users/push-token` calls `notifications.registerPushToken`.
- Public functions: `findUserByHandle`, `getUserContact`, `setKycTier`.
- **Account deletion (D-20):** signed in, `DELETE /account` with PIN and the word `DELETE`; blocked with
  `ACTIVE_BALANCE_EXISTS` if available or locked balance is above zero. Review sandbox users: return
  200, revoke sessions, enqueue `maintenance:reset-review-sandbox` (restore NGN 250,000 and sample
  transactions within seconds; the processor lives here). Real users: scrub PII (tombstone email,
  username and phone so they can be reused), revoke everything, keep ledger rows. Public path:
  `POST /account/deletion-request` (email, always answers 200, sends a single-use 30-minute link) and
  `POST /account/deletion-confirm` (token and password), same rules.

## Done when

Every route has tests for success and each error code; refresh rotation, grace window and reuse
detection are tested; a registered user can log in end to end against the stubs. Handoff has full
request and response shapes, because the frontend auth contract file is generated from them.
