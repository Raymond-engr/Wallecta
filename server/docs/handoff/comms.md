# Handoff: comms

Status: complete (every item of `tasks/comms.md`; see "Requests" and "Open questions")
Base commit: `64a7465` (`origin/staging`, platform-followups merged) · Last updated: 2026-12-16

## Purpose

Notifications (in-app rows, live `notification:new`, Expo push, email), the support ticket flow, receipts (JSON and a PDF), the email templates in the brand colour `#2f2fe4`, and the Expo push adapter. Other modules send a notification with `enqueueNotification`, open a ticket with `createTicket`, and explain their category on a receipt with `registerReceiptSource`.

## Public interface

Paths are relative to `src`. Import from the module folder only.

**`modules/notifications`**

- `registerPushToken(userId, token, platform: 'IOS' | 'ANDROID' | 'WEB'): Promise<void>`: upserts by token. A token seen again is refreshed and reactivated; a token now held by another signed-in user **moves to that user**. At most 10 active tokens per user (the oldest are deactivated). Throws `VALIDATION_ERROR` for an empty or over-512-character token.
- `deactivatePushToken(token): Promise<void>`: no-op for an unknown token. Call it on sign-out.
- `NOTIFICATION_TYPES`: `PIN_LOCKED`, `WITHDRAWAL_QUEUED`, `WITHDRAWAL_COMPLETED`, `SUPPORT_TICKET_UPDATED`. These have their own email template and default to all three channels. Any other `type` string works: default channels `in_app` and `push`, generic email only if the sender lists `email`.
- To send, nothing new: `enqueueNotification(input)` from `queues` (CONTRACTS section 6). For `WITHDRAWAL_*` pass `data: { reference, amount }` (strings); the email shows them.

**`modules/support`**

- `createTicket(userId, { type, message, transactionId?, flightBookingId? }): Promise<SupportTicket>`: `message` 5 to 2000 characters. Throws `VALIDATION_ERROR`; `NOT_FOUND` when the transaction (checked through `wallet.getTransaction`) or the flight booking is not the caller's. A second call for the same type and the same transaction or booking while that ticket is `OPEN` or `IN_PROGRESS` returns the existing ticket and alerts nobody. Alerts ops on Telegram with the ticket id, type and linked ids only (never the message).

**`modules/receipts`**

- `getReceipt(userId, reference): Promise<Receipt>`: `NOT_FOUND` for a missing or foreign reference (same answer for both). Case and surrounding spaces in `reference` are ignored.
- `renderReceiptPdf(userId, reference): Promise<Buffer>`: same errors. The PDF never prints secrets.
- `registerReceiptSource(category: TransactionCategory, source): void`: call once at module load. `source(tx) => Promise<{ details?: ReceiptLine[]; secrets?: ReceiptLine[] } | null>`. `tx` has only `id, userId, reference, direction, category, status, amountNgn, feeNgn, createdAt, settledAt`. The source must read only rows for `tx.id` and `tx.userId`. Registering the same function twice is a no-op; a different one for the same category throws.
- Types: `Receipt`, `ReceiptLine`, `ReceiptSource`, `ReceiptSourceResult`, `ReceiptTransaction`.

**`templates`** (shared layer; import from `templates`). Each returns `{ subject, html, text }`.

- `renderOtpEmail({ purpose: OtpPurpose, firstName, code, expiresInMinutes = 10 })`: one wording per purpose (`VERIFY_EMAIL`, `LOGIN_DEVICE`, `PASSWORD_RESET`, `WITHDRAWAL`, `CRYPTO_PAYOUT`). The code is in the body, never in the subject. **The OTP email is the only place an OTP is sent**: not a notification, not a job, not a push.
- `renderAccountDeletionEmail({ firstName, url, expiresInMinutes = 30 })`: button link (D-20). The URL is the secret: never queue or log it.
- `renderPinLockedEmail`, `renderWithdrawalQueuedEmail`, `renderWithdrawalCompletedEmail`, `renderSupportTicketEmail({ firstName, status, reference? })`, `renderGenericEmail({ firstName, title, body })`, `renderEmail` (the layout), `BRAND_COLOR`.

**`providers/push`**: `createExpoPushProvider()`, `isExpoPushToken(token)`; `getPushProvider({ sandbox })` now returns Expo in live mode (it threw before).

## HTTP endpoints

Money is a decimal string. All lists use the standard envelope and `meta: { page, limit, total, totalPages }`; `limit` defaults 20, max 100.

| Method and path | Middleware | Request | Response `data` | Error codes |
|---|---|---|---|---|
| `GET /api/v1/notifications` | rateLimit(120/min/user), requireAuth | query `page`, `limit`, `unread=true` | `Notification[]`, newest first | `UNAUTHORIZED`, `VALIDATION_ERROR`, `RATE_LIMITED` |
| `POST /api/v1/notifications/:id/read` | same | none | `Notification` | `UNAUTHORIZED`, `VALIDATION_ERROR`, `NOT_FOUND` (also for someone else's), `RATE_LIMITED` |
| `GET /api/v1/support/tickets` | rateLimit(60/min/user), requireAuth | query `page`, `limit`, `status` | `Ticket[]`, newest first, own only | `UNAUTHORIZED`, `VALIDATION_ERROR`, `RATE_LIMITED` |
| `GET /api/v1/admin/support/tickets` | requireAuth, role KYC_SUPPORT, FINANCE_OPS or SUPER_ADMIN | query `page`, `limit`, `status`, `type`, `userId` | `AdminTicket[]`, **oldest first** | `UNAUTHORIZED`, `FORBIDDEN`, `VALIDATION_ERROR` |
| `POST /api/v1/admin/support/tickets/:id/assign` | same | none | `AdminTicket` (now `IN_PROGRESS`, `handledById` = caller) | `FORBIDDEN`, `NOT_FOUND`, `CONFLICT` (held by a colleague, or closed), `VALIDATION_ERROR` |
| `POST /api/v1/admin/support/tickets/:id/resolve` | same | `{ outcome?: "RESOLVED" \| "REJECTED" (default RESOLVED), reason: string 3 to 1000 }` | `AdminTicket` | `FORBIDDEN`, `NOT_FOUND`, `CONFLICT` (already closed), `VALIDATION_ERROR` |
| `GET /api/v1/receipts/:reference` | rateLimit(60/min/user), requireAuth | none | `Receipt` | `UNAUTHORIZED`, `VALIDATION_ERROR`, `NOT_FOUND`, `RATE_LIMITED` |
| `GET /api/v1/receipts/:reference/pdf` | same | none | **binary** `application/pdf`, `Content-Disposition: attachment`, `Cache-Control: private, no-store` (errors are the normal JSON envelope) | same |

Shapes (ISO strings for dates):

```
Notification = { id, type, title, body, data: object | null, readAt: string | null, createdAt }
Ticket       = { id, type: "FLIGHT_MODIFICATION" | "REFUND" | "OTHER",
                 status: "OPEN" | "IN_PROGRESS" | "RESOLVED" | "REJECTED",
                 message, resolution: string | null, transactionId | null,
                 flightBookingId | null, createdAt, updatedAt }
AdminTicket  = Ticket + { userId, handledById: string | null }
Receipt      = { reference, category, label, direction: "CREDIT" | "DEBIT", status, currency: "NGN",
                 amount, fee, total, createdAt, settledAt: string | null,
                 details: [{ label, value }], secrets: [{ label, value }] }
```

`Receipt.total` is what moved through the wallet: amount plus fee for a debit, amount minus fee for a credit. `secrets` is filled only when `status` is `SUCCESS`. A user never sees `handledById`.

**Socket event** `notification:new` (to the user's room): a `Notification` (same shape as above).

## Data

No schema change and no migration. Tables used: `Notification`, `PushToken`, `SupportTicket` (owned here); `AuditLog` (through `writeAudit`). Invariants: a `Notification` row is created at most once per job (its id is derived from the job); a `SupportTicket` leaves `OPEN` only through a conditional update, and `RESOLVED` and `REJECTED` are final.

## Queues, jobs, events, webhooks

- **Processes `notifications:send`** (`NotificationInput`, CONTRACTS section 6). The payload is validated again; an invalid one fails at once without retries. `NotificationChannel` has no `socket` value, so **`in_app` means the row plus the live `notification:new` event**.
- Channels run one by one: in-app, then push, then email. A channel that fails is logged (error code only) and the job throws so BullMQ retries it (5 attempts, exponential from 1 s). Finished channels are remembered in Redis (`notification:done:<id>`, 24 h) and skipped on a retry, so a failing mail server never repeats a push. A channel with nobody to reach (no device, no email) counts as done.
- Permanent failures are not retried: the user is gone (`NOT_FOUND`, FK error), or the vendor refused the request (`PROVIDER_REJECTED`).
- A device Expo answers `DeviceNotRegistered` is deactivated. If every device was refused for another reason (rate limit, unknown), the push is retried.
- **Enqueues** `notifications:send` from support (`SUPPORT_TICKET_UPDATED`, job id `support-<ticketId>-<status>`).
- Emits `notification:new` through `emitToUser`.

## Config

- `EXPO_ACCESS_TOKEN` (already in the env schema): sent as `Authorization: Bearer` when set. Needed only if "enhanced push security" is on in the Expo dashboard.
- `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`: support ticket alerts (already there).
- `PROVIDERS_MODE=fake` and review sandbox accounts get the fake push and email providers.

## Rules that must not be broken

- Never put an OTP, a token, a PIN or a link secret in a notification, a push, a job payload or a log. `renderOtpEmail` and `renderAccountDeletionEmail` are called by the module that holds the secret.
- A receipt shows only the owner's data. `receipts.transaction.ts` selects an explicit column list; never widen it to `cost`, `profit`, `pricingSnapshot`, `providerRef`, `failureReason`, `metadata` or `needsReview`.
- Receipt secrets go only in the JSON, only for `SUCCESS`, never in the PDF (it is made to be shared).
- A foreign or missing id is `NOT_FOUND` with the same message (notifications, receipts, flight bookings).
- Resolving a ticket writes the audit row in the same transaction as the status change. The reason is the answer the user reads; it is kept out of the notification body (a push shows on a lock screen).
- Log error codes, never error objects, from the email and push paths: vendor errors can carry addresses and tokens.

## Decisions

- **`in_app` is row plus live event.** The frozen `NotificationChannel` type has no `socket`.
- **Idempotency without a schema change.** The row id is a UUID derived from the BullMQ job id and timestamp (so a reused id after a Redis flush cannot match an old row); per-channel completion is a Redis set. A crash between a send and its marker can send that one channel twice; clients dedupe by `notificationId`.
- **A token moves to the user who registered it last** (shared or resold phones), and each user keeps at most 10 active tokens.
- **Only Expo tokens are pushed**, and only for `IOS` and `ANDROID`. A `WEB` token is stored but not used (no web push service). A token that is not in Expo's format is treated as `DeviceNotRegistered` without a request.
- **Expo errors:** 429, 5xx and network errors are `PROVIDER_UNAVAILABLE` (retry); other 4xx are `PROVIDER_REJECTED` (do not retry, logged with Expo's error codes).
- **Receipts read `Transaction` directly in one function** (`receipts.transaction.ts`), the one ownership exception, because CONTRACTS section 8 has no lookup by reference. It selects safe columns only. See Requests.
- **Receipt sources are registered by the owning module** (`registerReceiptSource`), the same idea as `registerStatusResolver`, so receipts needs no import of bills, giftcards, esims or flights and no read of their tables.
- **`Receipt` replaces the platform-core stub `{ reference, url }`**, which that handoff said the receipts agent may adjust. The PDF has its own route instead of a `url` field.
- **The PDF is written by hand** (`pdf-writer.ts`, standard Helvetica, no new dependency), so this patch does not touch `package.json` or the lockfile that the parallel tasks may also change. Text is Latin-1; amounts print as `NGN 1,500.00` (the standard fonts have no naira sign). Layout is plain: brand band, amount, labelled rows, footer; long details run onto more pages.
- **The share image (PNG) is left to the client.** A server-side PNG needs a rasteriser dependency.
- **Support:** staff can only assign a ticket to themselves (a colleague's claim is `CONFLICT`); two simultaneous claims: one wins. There is no `POST /support/tickets` for users, because CONTRACTS lists none: tickets are opened by other modules through `createTicket` (for example flights). Admin list is oldest first, the queue staff work through.
- **Admin roles:** `KYC_SUPPORT` and `FINANCE_OPS`; `SUPER_ADMIN` always passes `requireRole`.
- **Test files changed outside this area:** `modules/__tests__/registry.test.ts` (admin routes on `support`, workers on `notifications`, stubs list) and `followup-stubs.test.ts` (`createTicket` and `renderReceiptPdf` are no longer stubs).
- **`BRAND_COLOR` is `#2f2fe4`** (answers platform-core's open question 5); `BRAND_TINT` `#eeeefd` is a pale tint for the code box.

## Verified / not verified

Ran in a sandbox with PostgreSQL 16 and Redis 7 from apt, `TEST_DATABASE_URL` and `TEST_REDIS_URL` set (database built by applying `prisma/migrations/*/migration.sql` with `psql`), Node 22 (`engines` says 24). Integration tests ran, none skipped:

- `npm run typecheck`, `npm run lint` (no warnings), `npm run lint:selftest` (28/28), `npm run build`: pass.
- `npm test`: 60 files, 625 tests pass (platform-followups alone: 47 files, 498).
- A real BullMQ worker was started through `notificationsModule.startWorkers()`: a notification enqueued with `enqueueNotification` is delivered on all channels, and a failed email is retried on BullMQ's 1 s backoff without a second push or row.
- Mutation checks: skipping the finished-channel filter fails the retry tests; removing the `status: 'OPEN'` condition on claiming fails the claim and closed-ticket tests.
- The sample PDF passes `qpdf --check`, `pdftotext` reads every line back (including parentheses and curly quotes), and the page was rendered with `pdftoppm` and looked at.

Not verified:

- **The Expo adapter against the real service.** The sandbox cannot reach `exp.host` and has no device token. It is tested against the shapes in Expo's documentation (checked 2026-12-15). Send one push to a real device before launch.
- **Push receipts** (Expo's second step, see Open questions): not built.
- **Email in a real mail client or a mail catcher.** HTML is tested for content and escaping only.
- Applying this patch **on top of the wallet and identity patches**: both were in progress. Files this patch edits that others may also touch are listed under Requests.
- `prisma migrate deploy` (same limit as platform-followups).

## Requests

1. **identity (users module):** add `isReviewSandbox: boolean` to `UserContact`. Notifications reads it through an optional cast today, so a review account would reach the real email and push vendors until it exists. Call `registerPushToken` from `POST /users/push-token` and `deactivatePushToken` on sign-out. Use `renderOtpEmail` for every OTP email and `renderAccountDeletionEmail` for the deletion link (never enqueue them).
2. **wallet:** export `getTransactionByReference(userId, reference)` (owner only, `NOT_FOUND` otherwise), then replace the body of `receipts.transaction.ts` with a call to it. Register receipt sources for `WITHDRAWAL`, `P2P` and `DEPOSIT` (bank and account name, counterparty display name). Send `WITHDRAWAL_QUEUED` and `WITHDRAWAL_COMPLETED` with `NOTIFICATION_TYPES` and `data: { reference, amount }`.
3. **bills, giftcards, esims, flights:** call `registerReceiptSource(category, fn)` at module load; the source decrypts its own secrets (utility token, gift card code, eSIM activation, e-ticket) only for the transaction owner. **flights:** export an ownership check and replace `assertOwnsFlightBooking` in `support.service.ts`; the modification request route calls `createTicket`.
4. **admin dashboard:** the ticket queue is `GET /api/v1/admin/support/tickets`.
5. `docs/CONTRACTS.md`: document `registerReceiptSource`, `NOTIFICATION_TYPES`, the `Receipt` shape, `GET /receipts/:reference/pdf`, the support admin routes, the `notification:new` payload, and that `in_app` covers the socket event.
6. `docs/handoff/platform-core.md`: open question 5 (brand colour) is answered; the push adapter now exists.
7. Frontend contract file: copy the shapes above.

## Open questions

1. **Push receipts.** Expo reports a device that uninstalled the app mostly in receipts (`POST /push/getReceipts`, about 15 minutes after sending), not in the send answer. Today only the send-time `DeviceNotRegistered` deactivates a token, so dead tokens linger until the 10-token cap pushes them out. Build the receipt check? It needs a place to remember ticket ids (Redis is enough) and a recurring job.
2. **users and notifications import each other** by contract (`getUserContact`, `registerPushToken`). It works because both only call each other inside functions, but it breaks ARCHITECTURE rule 4.4. Accept, or have the identity agent pass the contact in another way?
3. Should the PDF ever include secrets (for example the electricity token)? It does not today.
4. Should users be able to open a general ticket (`POST /support/tickets`)? CONTRACTS lists none.
5. Should staff be able to assign a ticket to a colleague? Only self-assign exists.

## File map

- `templates/emails/styles.ts`: `BRAND_COLOR`, `BRAND_TINT`. `templates/emails/messages.ts`: all message templates. `templates/index.ts`: exports. `templates/emails/__tests__/messages.test.ts`.
- `providers/push/expo.ts`: Expo adapter. `providers/push/index.ts`: live mode builds it. `providers/__tests__/expo.test.ts`.
- `modules/notifications/notifications.catalog.ts`: types and default channels. `.email.ts`: type to template. `.schema.ts`: job payload, list query. `.service.ts`: tokens, list, mark read. `.jobs.ts`: the `send` processor and `startNotificationWorkers`. `.controller.ts`, `.routes.ts`, `index.ts`. Tests: catalog, service, jobs, routes, worker.
- `modules/support/support.service.ts`: `createTicket`, user list. `support.admin.service.ts`: list, claim, resolve. `support.schema.ts`, `support.controller.ts`, `support.admin.controller.ts`, `support.routes.ts`, `support.admin.routes.ts`, `index.ts`. Tests: service, routes, admin.
- `modules/receipts/receipts.service.ts`: `getReceipt`, `renderReceiptPdf`. `receipts.sources.ts`: registry. `receipts.transaction.ts`: the owner lookup. `receipts.types.ts`, `receipts.format.ts` (labels, naira, Lagos time), `receipts.pdf.ts` (layout), `pdf-writer.ts` (PDF writer), `receipts.schema.ts`, `receipts.controller.ts`, `receipts.routes.ts`, `index.ts`. Tests: pdf-writer, service, routes.
- `modules/__tests__/registry.test.ts`, `followup-stubs.test.ts`: updated.
