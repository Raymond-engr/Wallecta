# Handoff: identity

Status: complete (every item of `tasks/identity.md`; see "Requests" and "Open questions")
Base commit: `021deb0` (`origin/staging`, platform-followups and comms merged) · Last updated: 2026-12-17

## Purpose

The `auth` module (signup, email codes, login, device checks, tokens, password reset, transaction PIN) and the `users` module (profile, lookup for P2P, saved beneficiaries, push tokens, account deletion, the review-account reset job). Other modules reach a person through `findUserByHandle`, `getUserContact` and `setKycTier`.

## Public interface

Paths are relative to `src`. Import from the module folder only.

**`modules/users`**

- `findUserByHandle(tagOrEmail): Promise<UserHandle | null>`: `@name`, `name` or an email, any letter case. Returns `{ id, username, firstName, lastName }` only for an account that can be paid: role `USER`, not suspended, not deleted, email verified. `null` otherwise (never throws). It does not separate review accounts from real ones: wallet must refuse a transfer between the two groups (D-03).
- `getUserContact(userId): Promise<UserContact>`: `{ userId, email, phone, firstName, lastName, isReviewSandbox }`. Throws `NOT_FOUND` for a missing **or deleted** account, so nothing is ever sent to a tombstone address.
- `setKycTier(userId, tier: 0 | 1 | 2, tx): Promise<void>`: runs on the caller's transaction. Throws `NOT_FOUND` for a missing or deleted user. It sets the tier whatever it was (downgrades included); the caller audits.
- `resetReviewSandbox(job)`: the `maintenance:reset-review-sandbox` processor, exported so tests and ops tooling can run it directly.
- Types: `UserHandle`, `UserContact`.

**`modules/auth`** (used by `users`; nothing else should need these)

- `revokeAllSessions(userId)`, `forgetDevices(userId)`, `sendOtpEmail(user, purpose, flow?)`, `queueSecurityAlert(userId, type, title, body)`, `emailSchema`, `nameSchema`.
- `sendOtpEmail` returns `false` (never throws) when a code went out less than 60 seconds ago or the mail server refused. `queueSecurityAlert` never throws.

Dependencies on other modules: `wallet.createWallet` (signup), `wallet.getBalances` (deletion), `wallet.creditNow` and `wallet.debitNow` (review reset), `notifications.registerPushToken` and `deactivatePushToken`, `templates.renderOtpEmail`, `renderAccountDeletionEmail`, `renderGenericEmail`.

## HTTP endpoints

Envelope: success `{ success: true, message, data, meta? }`; error `{ success: false, message, error: { code, details?, data? } }`. `details` is `[{ field, message }]`. All routes are under `/api/v1`.

Headers used: `x-device-id` (8 to 128 characters from `A-Za-z0-9._-`, created once by the client and kept), `x-app-surface: mobile` (any other value or none means web), `x-otp-code` (6 digits), `x-transaction-pin` (4 digits), `Authorization: Bearer <accessToken>`.

Shapes:

```
AuthUser  = { id, firstName, lastName, username, email, phone, role, kycTier, referralCode, hasPin }
Tokens    = { accessToken, tokenType: "Bearer", expiresIn: 900, refreshToken? }   // refreshToken only for mobile
Profile   = { id, firstName, lastName, username, email, phone, dateOfBirth: "YYYY-MM-DD" | null, role,
              kycTier, referralCode, hasPin, pinLockedUntil: ISO | null, emailVerified, createdAt }
Beneficiary = { id, category, label, identifier, providerCode, metadata: object | null, createdAt }
category  = "AIRTIME" | "DATA" | "ELECTRICITY" | "CABLE" | "BETTING" | "BANK" | "WALLECTA_TAG"
```

Web gets the refresh token as the cookie `wallecta_refresh` (`HttpOnly`, `Secure` outside development and test, `SameSite=Lax`, `Path=/api/v1/auth`, no `Domain` unless `COOKIE_DOMAIN` is set, 30 days). The browser sends it only to `/api/v1/auth/*`.

### auth

| Method and path | Middleware | Request | Response `data` | Error codes |
|---|---|---|---|---|
| `POST /auth/register` | rateLimit(10/h/ip) | body `{ firstName, lastName, username, phone, email, password, referralCode? }`. Names: letters, spaces, `'`, `.`, `-`, 1 to 50. `username`: trimmed and lowercased, `^[a-z0-9]{3,20}$`, not reserved. `phone`: Nigerian mobile, stored E.164. `email`: trimmed, lowercased. `password`: 8 to 128, no other rule. `referralCode`: 6 to 12 of `A-Z0-9`, any case. | `201` `{ email, emailVerificationRequired: true, otpSent: boolean, retryAfterSeconds: 60 }`. No tokens. `otpSent: false` means the mail server refused: show "resend". | `VALIDATION_ERROR` (also an unknown `referralCode`), `CONFLICT` (`details` names each taken field: `email`, `username`, `phone`), `RATE_LIMITED` |
| `POST /auth/verify-email` | rateLimit(10/15m/ip) | body `{ email, otp }`; optional `x-device-id` (the device is remembered), `x-app-surface` | `Tokens` + `{ user: AuthUser }`; web also gets the cookie | `OTP_INVALID` (see note), `ACCOUNT_SUSPENDED`, `VALIDATION_ERROR`, `RATE_LIMITED` |
| `POST /auth/resend-otp` | same bucket | body `{ email }` | `{ retryAfterSeconds: 60 }`, **always**, for any email | `VALIDATION_ERROR`, `RATE_LIMITED` |
| `POST /auth/login` | rateLimit(10/15m/ip) | body `{ email, password }`; `x-device-id` required (except for the review account); `x-otp-code` when answering `OTP_REQUIRED`; `x-app-surface` | `Tokens` + `{ user: AuthUser }`; web also gets the cookie | `UNAUTHORIZED` (wrong password or unknown email, same answer), `ACCOUNT_SUSPENDED` (suspended or deleted), `EMAIL_NOT_VERIFIED` (a fresh code is emailed), `OTP_REQUIRED` (`error.data.reason = "NEW_DEVICE"`, a code is emailed), `OTP_INVALID`, `VALIDATION_ERROR` (missing or malformed `x-device-id`), `RATE_LIMITED` |
| `POST /auth/refresh` | rateLimit(60/15m/ip), separate bucket from login | web: the cookie. Mobile (`x-app-surface: mobile`): body `{ refreshToken }`. A mobile request never has its cookie read and a web request never has its body read. | `Tokens` (no `user`); the cookie is rotated | `UNAUTHORIZED` (the cookie is cleared), `ACCOUNT_SUSPENDED`, `RATE_LIMITED` |
| `POST /auth/logout` | rateLimit(30/15m/ip) | optional `Authorization`; the cookie or body `{ refreshToken }`. Not behind `requireAuth`, so an expired access token can still log out. | `{}` (cookie cleared). Always 200, even with no token. | `RATE_LIMITED` |
| `POST /auth/forgot-password` | rateLimit(10/15m/ip, shared with verify and resend) | body `{ email }` | `{ retryAfterSeconds: 60 }`, always | `VALIDATION_ERROR`, `RATE_LIMITED` |
| `POST /auth/reset-password` | rateLimit(10/15m/ip) | body `{ email, otp, newPassword }`; optional `x-device-id` | `{}`; the cookie is cleared. Every session ends. | `OTP_INVALID` (also an unknown email), `VALIDATION_ERROR`, `RATE_LIMITED` |
| `POST /auth/pin` | rateLimit(10/15m/user), requireAuth | body `{ pin }` (4 digits) | `201` `{ hasPin: true }` | `UNAUTHORIZED`, `EMAIL_NOT_VERIFIED`, `CONFLICT` (already set), `VALIDATION_ERROR`, `RATE_LIMITED` |
| `PATCH /auth/pin` | same bucket, requireAuth, old PIN checked only when `x-transaction-pin` is sent | body `{ newPin, password?, otp? }`. Send the old PIN in `x-transaction-pin`, **or** `password` and `otp` (from `POST /auth/pin/otp`). The second way also recovers a locked PIN. | `{ hasPin: true }` | `PIN_REQUIRED` (none set yet), `INVALID_PIN`, `PIN_LOCKED`, `FORBIDDEN` (wrong password), `OTP_INVALID`, `VALIDATION_ERROR` (neither way supplied), `UNAUTHORIZED`, `RATE_LIMITED` |
| `POST /auth/pin/otp` | same bucket, requireAuth | none | `{ retryAfterSeconds: 60 }` | `UNAUTHORIZED`, `RATE_LIMITED` |

`OTP_INVALID` note: one answer, status 400, for a wrong code, an expired code, five spent tries, an unknown email and an already verified email. For a wrong code on a real account, `error.data.remainingAttempts` is present.

### users

| Method and path | Middleware | Request | Response `data` | Error codes |
|---|---|---|---|---|
| `GET /users/me` | requireAuth | none | `Profile` | `UNAUTHORIZED` |
| `PATCH /users/me` | rateLimit(20/h/user), requireAuth | strict body, at least one of `{ firstName?, lastName?, phone?, dateOfBirth? }` (`YYYY-MM-DD`, not in the future). Unknown keys (`email`, `username`, `role`) are refused. A new `phone` needs `x-otp-code`. | `Profile` | `OTP_REQUIRED` (`error.data.field = "phone"`, a code is emailed, nothing is applied), `OTP_INVALID`, `CONFLICT` (number taken; checked before a code is sent), `VALIDATION_ERROR`, `UNAUTHORIZED`, `RATE_LIMITED` |
| `GET /users/lookup?query=` | rateLimit(30/10m/user), requireAuth | `query`: `@username`, `username` or an email, 3 to 254 characters | `{ username, displayName }`, for example `"Ngozi E."` | `NOT_FOUND` (unknown, staff, suspended, unverified, deleted, or a review account seen from a real one and the reverse), `VALIDATION_ERROR`, `UNAUTHORIZED`, `RATE_LIMITED` |
| `POST /users/push-token` | rateLimit(20/h/user), requireAuth | `{ token: 10 to 512 chars, platform: "IOS" \| "ANDROID" \| "WEB" }` | `{}` | `VALIDATION_ERROR`, `UNAUTHORIZED`, `RATE_LIMITED` |
| `DELETE /users/push-token` | same | `{ token }` | `{}` | same. Call it just before `POST /auth/logout`. |
| `GET /users/beneficiaries` | requireAuth | query `page`, `limit` (default 20, max 100), `category?` | `Beneficiary[]`, newest first, `meta` | `VALIDATION_ERROR`, `UNAUTHORIZED` |
| `POST /users/beneficiaries` | requireAuth | `{ category, label (1 to 60), identifier (1 to 64), providerCode? (to 32), metadata? }`. `BANK`: `identifier` is 10 digits and `providerCode` is required. `WALLECTA_TAG`: a username, stored lowercase without `@`. `metadata`: flat object, at most 20 keys, string, number, boolean or null values. | `201` `Beneficiary` | `VALIDATION_ERROR`, `CONFLICT` (same user, category, identifier and provider), `LIMIT_EXCEEDED` (200 saved), `UNAUTHORIZED` |
| `PATCH /users/beneficiaries/:id` | requireAuth | `{ label?, metadata? }`, at least one | `Beneficiary` | `NOT_FOUND` (also for someone else's), `VALIDATION_ERROR`, `UNAUTHORIZED` |
| `DELETE /users/beneficiaries/:id` | requireAuth | none | `{}` | `NOT_FOUND` (also for someone else's), `VALIDATION_ERROR`, `UNAUTHORIZED` |

### account

| Method and path | Middleware | Request | Response `data` | Error codes |
|---|---|---|---|---|
| `DELETE /account` | rateLimit(5/h/user), requireAuth, validate, requirePin | body `{ confirmation: "DELETE" }`; header `x-transaction-pin` | `{}`, message `Your account was deleted` (a review account gets the same answer) | `PIN_REQUIRED`, `INVALID_PIN`, `PIN_LOCKED`, `ACTIVE_BALANCE_EXISTS` (status 400), `VALIDATION_ERROR`, `UNAUTHORIZED`, `RATE_LIMITED` |
| `POST /account/deletion-request` | rateLimit(5/h/ip) | `{ email }` | `{}`, always 200 | `VALIDATION_ERROR`, `RATE_LIMITED` |
| `POST /account/deletion-confirm` | rateLimit(10/15m/ip) | `{ token, password }` | `{}` | `VALIDATION_ERROR` (link expired, used or burned), `UNAUTHORIZED` (wrong password), `ACTIVE_BALANCE_EXISTS`, `RATE_LIMITED` |

The emailed link is `${WEB_MAIN_ORIGIN}/account/delete?token=<43 characters>`. The page reads `token` from the query string and posts it with the password. The path is one constant (`CONFIRM_PATH` in `users.account.service.ts`).

## Data

No schema change and no migration. Tables used: `User` (all credential and PIN columns), `SavedBeneficiary`, `AuditLog` (one `ACCOUNT_DELETED` row per deletion, with no personal data).

Redis keys (all written here):

| Key | Value | TTL |
|---|---|---|
| `session:<sid>` | JSON `{ userId, surface, createdAt }`; live while it exists | 30 days, renewed on every refresh |
| `sessions:user:<userId>` | set of live `sid`s, for "end everything" | 30 days, renewed on every refresh (an index that lapsed before a session did would leave that session alive after a password reset) |
| `refresh:<keyedHash>` | JSON `{ sid, userId, status: "active" \| "rotated" }` | 30 days |
| `refresh-grace:<oldHash>` | the successor token, encrypted (AAD = the old hash) | `REFRESH_GRACE_SECONDS` |
| `devices:<userId>` | sorted set of keyed device hashes, newest 20 | 180 days |
| `account-deletion:<hash>`, `account-deletion:user:<userId>`, `account-deletion:tries:<hash>`, `account-deletion:cooldown:<userId>` | link record, the user's current link, wrong-password count, 60 s ask guard | 30 minutes, 30 minutes, 30 minutes, 60 seconds |

Invariants:

- A refresh token is never stored in the clear, in Redis or anywhere else. The only plaintext copy outside the client is the encrypted successor held for 30 seconds.
- A deleted user keeps their row and id. Email, username and phone become `deleted+<id>@wallecta.invalid`, `deleted_<id>` and `deleted-<id>` (characters real input cannot contain, so they never collide and the real values are free again). Names become `Deleted User`, `passwordHash` is `!deleted` (never verifies), the PIN and date of birth are cleared, `deletedAt` is set, `referralCode` and `referredById` stay.
- Only accounts with `isReviewSandbox` are ever reset; the job refuses any other user.

## Queues, jobs, events, webhooks

- Processes `maintenance:reset-review-sandbox` (`{ userId }`), through `startWorkers` of `usersModule`. It signs the account out everywhere, forgets its devices, deletes its saved beneficiaries, clears the PIN lock, and puts the balance back to NGN 250,000 with wallet adjustments (card-funded money is debited first). Wallet calls carry `sandbox-reset-<jobId>-restricted|credit|debit` as the idempotency key, so a retry does not apply twice.
- Enqueues `notifications:send` for `PASSWORD_CHANGED`, `PIN_CHANGED` and `PHONE_CHANGED` (channels `email`, `in_app`; title and body only, nothing secret). The PIN lock alert is the PIN middleware's, delivered by notifications.
- Enqueues `maintenance:reset-review-sandbox` when a review account asks to delete itself, by either route.
- OTP codes and the deletion link go straight to the email provider, never through a queue.

## Config

Needs Redis 6 or newer (`KEEPTTL` in the rotation script); tests ran on 7. Reads `ACCESS_TOKEN_TTL_SECONDS` (900), `REFRESH_TOKEN_TTL_DAYS` (30), `REFRESH_GRACE_SECONDS` (30), `WEB_MAIN_ORIGIN` (the deletion link), `COOKIE_DOMAIN`. No new variables.

## Rules that must not be broken

- Login says nothing about an account until the password is right: unknown email and wrong password are the same 401 with the same timing (a throwaway hash is verified). `ACCOUNT_SUSPENDED` and `EMAIL_NOT_VERIFIED` come only after a correct password.
- `resend-otp`, `forgot-password` and `deletion-request` answer 200 and the same body for every email. A code that cannot be sent (cooldown, mail failure) never changes the answer.
- A signup code works only for an unverified account. `VERIFY_EMAIL` is reused for the phone-change code, which is safe only because of this: do not let `verify-email` accept a verified account.
- A refresh token used after its grace window revokes the whole session. Rotation is one Lua script (`ROTATE_SCRIPT` in `auth.sessions.ts`); do not split it into several Redis calls.
- `DELETE /account` validates the body before it checks the PIN, so a malformed request costs no PIN try.
- Never put a token, a code, a PIN or a password in a job payload or a log line.
- Money moves only through wallet. The review reset uses `creditNow` and `debitNow` and never writes a wallet table.

## Decisions

- **Known devices live in Redis only.** A lost set costs one extra emailed code per device and no lockout. A table would need a migration the Prisma engine could not generate here. If device history should be visible to the user or support, add a table later.
- **The review account skips the device code.** Its mailbox is not one we read, and a store reviewer must be able to sign in. A real user with no `x-device-id` gets `VALIDATION_ERROR`.
- **Deletion also blocks on the card-funded (restricted) balance**, not only available and locked as the brief says. That money is the person's own and deleting would strand it. Bonus does not block (promo money).
- **A password reset marks an unverified email as verified.** The code proves the mailbox, the same proof as the signup code, and otherwise an unverified person who forgot the password has no way in.
- **Reset ends all sessions and forgets all devices**, except the device that did the reset (when `x-device-id` was sent).
- **Reused OTP purposes.** `OtpPurpose` is frozen, so the PIN recovery code uses `PASSWORD_RESET` and the phone change code uses `VERIFY_EMAIL`. Their emails have their own wording (`FLOW_COPY` in `auth.mail.ts`) so a PIN change never says "reset your password". The cooldown is shared per purpose: a person who asks for a PIN code and then a password code inside 60 seconds gets no second email.
- **Lookup separates review accounts from real ones in both directions**, and never returns an id, email or phone.
- **Logout is not behind `requireAuth`**: possession of a valid access token or the refresh token is the proof, so an expired access token still signs out.
- **Referral codes** are 8 characters from `ABCDEFGHJKLMNPQRSTUVWXYZ23456789` (no `0`, `O`, `1`, `I`). A deleted referrer's code stops working for new signups.
- **Login rate limit is per address**, 10 per 15 minutes, because mobile networks share addresses and a per-email lock would let anyone lock a victim out. The per-account guards are the email code attempts and the PIN counters.
- **Tests mock `wallet` and `notifications` completely**, not with `importOriginal`. The modules import each other, and a partial mock loads a second, unmocked copy of `users` (the push token test failed this way). `module-imports.test.ts` proves all four load orders work.

## Verified / not verified

Verified, on Postgres 16 and Redis 7 (the migration applied with `psql`), on top of `021deb0`: `npm run typecheck`; `npm run lint -- --max-warnings=0`; `npm run lint:selftest` (28/28); `tsc -p tsconfig.build.json --noEmit`; `npm test`: 74 files, 767 tests, none skipped (142 new).

Mutation checks: each of these breaks at least one test: reuse detection off, grace window off, `verify-email` accepting verified accounts, the review account needing a device code, reset keeping sessions, lookup mixing review accounts, lookup finding staff, deletion ignoring balances, a deletion link usable twice (8 of 8 runs, with the race forced), the PIN set not being atomic (8 of 8), the reset job touching a real account.

Not verified:

- `npm run db:migrate` and `prisma generate` against a real engine: the sandbox cannot download the Prisma engine, so `PRISMA_SCHEMA_ENGINE_BINARY=/bin/true` stood in. There is no schema change.
- Any real email, push or Telegram provider, and a real mail client. Tests use the fake providers.
- The wallet side of the review reset and of `createWallet`: wallet is a stub in this checkout, so tests replace it with spies. The assumptions are listed under Open questions 4 and 5.
- The cookie `Secure` flag (it is off under `NODE_ENV=test`).
- A real browser and a real phone against the cookie and header flows.

## Requests

1. **common (otp), templates:** add `PIN_RESET` and `PHONE_CHANGE` to `OtpPurpose` and their wording to `renderOtpEmail`. Then delete `FLOW_COPY`, the `flow` argument of `sendOtpEmail`, and `PIN_RECOVERY_PURPOSE` in identity.
2. **notifications:** `getUserContact` now returns `isReviewSandbox`; drop the optional cast. `deactivatePushToken(token)` is called by `DELETE /users/push-token`; there is no ownership check, so any signed-in caller who knows a token can deactivate it (tokens are not guessable).
3. **notifications and kyc:** deletion cannot scrub rows these modules own (push tokens, notification text, KYC documents and names). Add a hook (a job they process, or a function users calls) to remove them when an account is deleted. Until then those rows keep the old user id and, for KYC, personal data.
4. **wallet:** refuse a transfer between a review account and a real one (D-03); `findUserByHandle` does not check it. Consider a `resetSandboxWallet(userId)` (Open question 4).
5. **wallet:** reject or alert on a credit to a deleted user. Identity re-checks the balance after the commit and alerts ops, but a top-up that lands later is wallet's to catch.
6. **`docs/CONTRACTS.md`:** section 9: `UserContact.isReviewSandbox`; the routes `DELETE /users/push-token`, `POST /auth/pin/otp`, `POST /auth/refresh` (cookie or body), `POST /auth/logout`; `resetReviewSandbox` is exported; the header `x-device-id` is mandatory on login for real users; the Redis keys above.
7. **`docs/DECISIONS.md`:** record the restricted-balance rule and the review account skipping the device code (D-20 and D-03 neighbours).
8. **`src/modules/__tests__/registry.test.ts`:** edited here (users no longer a stub; `users` has workers and sits before `notifications` in the registry). Wallet and comms edit the same lines: keep every side.
9. **Frontend:** generate the auth contract from the tables above. The web client must create and keep `x-device-id`, send `credentials: "include"` to `/api/v1/auth/*`, call `DELETE /users/push-token` before `POST /auth/logout`, and own the 60 second resend timer (`retryAfterSeconds` is always 60 and the API never reveals a cooldown).
10. **Integrator, optional:** once comms is applied, nothing else in identity needs to change for templates: `sendOtpEmail`, the deletion link and the deleted-account email already use `renderOtpEmail`, `renderAccountDeletionEmail` and `renderGenericEmail`.

## Open questions

1. **Password rules.** Only length (8 to 128) is enforced. Add a complexity rule or a breached-password check?
2. **Unverified accounts hold an email forever.** Someone can register an address they do not own and block its owner (the owner gets `CONFLICT`). Options: let a new signup replace an unverified account older than a day, or purge unverified accounts on a schedule. Not built.
3. **Import cycles by contract** (comms Open question 2). users imports notifications (push tokens) and wallet (balances); notifications imports users (`getUserContact`); wallet will import users (`findUserByHandle`); auth imports wallet (`createWallet`). All calls happen inside functions, and `module-imports.test.ts` fails if one moves to load time. ARCHITECTURE 4.4 forbids cycles: amend it to allow call-time-only cycles through public functions, or invert one edge with a registered callback.
4. **Review account "sample transactions".** The ledger is append-only, so history cannot be deleted. The reset restores the balance and clears state, but sample transactions the reviewer created stay in the list. Ask wallet for a `resetSandboxWallet(userId)` that hides them, or accept that the list grows.
5. **Review reset wallet assumptions.** It assumes `debitNow` with category `ADJUSTMENT` may spend the restricted bucket and then available, and that bonus is left alone (a reviewer who earns bonus keeps it).
6. **Same device after a password reset.** Only the resetting device stays trusted. If product wants every device kept, drop `forgetDevices` from the reset.
7. **Should `x-device-id` be required for mobile at signup?** It is optional at `verify-email` and required at login.
8. **No per-account throttle on wrong passwords.** Login is limited per address (10 per 15 minutes), so a spread-out attack can guess one account's password without meeting a limit. A hard lock would let anyone lock a victim out; a growing delay per account, or a challenge after N failures, would not. Not built.

## File map

`modules/auth`
- `index.ts`: module and the small public surface used by users.
- `auth.routes.ts`: routes, rate-limit buckets, the optional old-PIN check.
- `auth.controller.ts`: request to service, cookies and headers.
- `auth.service.ts`: register, verify, resend, login, device check, refresh.
- `auth.password-reset.service.ts`: forgot and reset password.
- `auth.pin.service.ts`: set, change and recover the PIN, request its code.
- `auth.sessions.ts`: sessions, refresh tokens, the rotation script, revoke.
- `auth.devices.ts`: remembered devices.
- `auth.mail.ts`: `sendOtpEmail`, per-flow wording, `queueSecurityAlert`.
- `auth.tokens.ts`: surface, device id header, cookie and token body.
- `auth.password.ts`: argon2id hash and timing-safe verify.
- `auth.schema.ts`, `auth.constants.ts`: input schemas, cookie name and path, purposes.
- `__tests__/auth.schema.test.ts`: input rules.

`modules/users`
- `index.ts`: module, public functions, worker.
- `users.routes.ts`, `users.controller.ts`, `users.account.controller.ts`: HTTP.
- `users.service.ts`: profile, phone change, lookup, public functions, push token.
- `users.profile.ts`: profile select and serializer.
- `users.beneficiaries.service.ts`: beneficiaries.
- `users.account.service.ts`: both deletion routes.
- `users.jobs.ts`: review account reset.
- `users.schema.ts`: input schemas.
- `__tests__/module-imports.test.ts`: the import cycle in every load order.

`tests`
- `helpers/identity.ts`, `helpers/identity-account.ts`: app with auth and users only, call helper, codes, cookies, users.
- `integration/identity-register.test.ts`, `identity-login.test.ts`, `identity-tokens.test.ts`, `identity-password.test.ts`, `identity-pin.test.ts`, `identity-profile.test.ts`, `identity-lookup.test.ts`, `identity-beneficiaries.test.ts`, `identity-account-delete.test.ts`, `identity-account-link.test.ts`, `identity-sandbox-reset.test.ts`, `identity-coverage.test.ts` (every protected route returns 401, every bucket returns 429, the full journey).
