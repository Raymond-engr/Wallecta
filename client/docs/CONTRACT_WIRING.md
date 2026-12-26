# Wiring the frontend to the API contract

For the frontend developer. You do not need the backend repo. Everything the backend does for the
modules in `src/contract/STATUS.md` is described by the files in `src/contract/`.

## 1. What changes for you

- Types for requests and responses come from the contract, not from guesses in `src/types/api/`.
- Form rules (`firstName`, `phone`, `password`, `pin`) come from the contract's Zod schemas, so the
  form and the server accept exactly the same input.
- `src/lib/api-stubs.ts` returns the contract's `example` data, so your pages show the same shapes
  the real API will return.
- Where a route is not in the contract yet, keep your current stub. Nothing breaks.

## 2. Mapping: what the app calls today, and what the API serves

| Current call (in `src/store/api/authApi.ts`) | Real route | What to change |
|---|---|---|
| `POST /auth/login` | `POST /auth/login` | Add the `x-device-id` header (section 3). Handle `OTP_REQUIRED` and `EMAIL_NOT_VERIFIED`. Response is `{ accessToken, tokenType, expiresIn, user }`. |
| `POST /auth/register` | `POST /auth/register` | Body needs `firstName`, `lastName`, `username`, `phone`, `email`, `password`, optional `referralCode` (not a single `name`). Response has **no tokens**: go to the verify-email page. |
| (none) | `POST /auth/verify-email`, `POST /auth/resend-otp` | New pages or a step after signup: 6-digit code, resend button with a 60 second timer. Verifying signs the user in. |
| `GET /auth/me` | `GET /users/me` | Different path. `hasTransactionPin` is `hasPin`. There is no `location`. |
| `PATCH /auth/me` | `PATCH /users/me` | Different path. Only `firstName`, `lastName`, `phone`, `dateOfBirth`. A new phone needs the emailed code (`OTP_REQUIRED` flow, section 4). |
| `POST /auth/refresh` | `POST /auth/refresh` | Send `credentials: "include"` and no body on web. Response has no `user`. |
| `POST /auth/logout` | `POST /auth/logout` | Same path. Call `DELETE /users/push-token` first on a phone. |
| `POST /auth/change-password` | **not built** | Backend gap (section 5). Keep the stub. |
| `POST /auth/transaction-pin` | `POST /auth/pin` (create), `PATCH /auth/pin` (change) | The PIN is **4 digits**. Create once; change with the old PIN in the `x-transaction-pin` header, or password plus emailed code. |
| `DELETE /account` | `DELETE /account` | Needs the `x-transaction-pin` header and body `{ confirmation: "DELETE" }`. |
| (none) | `POST /account/deletion-request`, `POST /account/deletion-confirm` | New public page `/account/delete?token=...` (reads `token`, asks for the password). Also a "Delete my account" request form for signed-out users. |
| `GET/POST/DELETE /users/beneficiaries` | same paths | Shape differs: `category` is `AIRTIME \| DATA \| ELECTRICITY \| CABLE \| BETTING \| BANK \| WALLECTA_TAG`, plus `providerCode` and flat `metadata`. Add `PATCH /users/beneficiaries/:id`. |
| (none) | `GET /users/lookup?query=` | For P2P: show `displayName` ("Ngozi E.") before the user confirms. |
| (none) | `GET /config` | Call on the landing page and at app start to hide products that are not switched on. |

## 3. The device id

The login API needs `x-device-id` (8 to 128 characters from `A-Za-z0-9._-`). Create it once with
`crypto.randomUUID()` the first time the app runs, keep it in `localStorage`, and send it on every
request to `/auth/*` (put it in the base query's `prepareHeaders`). A new device triggers an email
code at login, which is why it must stay stable. Never regenerate it on logout.

## 4. Flows to build exactly

**Login:** call `login` with the device id. If it answers `OTP_REQUIRED` (`error.data.reason` is
`NEW_DEVICE`), show a 6-digit box and call `login` again with the same email and password plus the
header `x-otp-code`. If it answers `EMAIL_NOT_VERIFIED`, go to the verify-email page (a code was
sent). `UNAUTHORIZED` is "wrong email or password" (the API does not say which).

**Session:** the refresh token is an HttpOnly cookie (`wallecta_refresh`); the browser sends it only
to `/api/v1/auth/*`. Keep the access token in memory (see `src/lib/token-storage.ts`), refresh on
`UNAUTHORIZED` once (share one refresh between parallel requests), and log out if the refresh fails.

**Resend timers:** `retryAfterSeconds` is always 60. The page owns the countdown; the API never
tells you the time left.

**Phone change:** `PATCH /users/me` with the new phone. The API answers `OTP_REQUIRED` with
`error.data.field = "phone"`, emails a code and applies nothing. Show the code box and send the same
request again with `x-otp-code`.

**Errors:** switch on `error.code`. `RATE_LIMITED` (429) means "try again later", never "wrong
password". For `VALIDATION_ERROR` map `error.details[].field` to form fields.

## 5. Not in the backend yet

Keep the stub for these and expect them later. They are on the backend developer's list.

- `POST /auth/change-password` for a signed-in user.
- `GET /referrals` (referral summary: code, invited, earnings). The referral **code** is already in
  `AuthUser.referralCode`.
- `location` on the profile. User `preferences` (theme and similar) are a frontend concern for now.
- Everything for modules marked "Waiting" in `STATUS.md`.

## 6. Checks

`npx tsx scripts/check-contract.ts` after any contract change. `npm run lint` and the type check as usual.
