# Task: comms (wave 1)

Area `comms`: `notifications`, `receipts` and `support`. Owns those three module folders and
`prisma/schema/{notifications,support}.prisma`, plus `src/providers/{email,push}`.

## notifications

- Processor for queue `notifications`, job `send { userId, type, title, body, data?, channels? }`:
  channels email (SMTP adapter, templates under `src/templates`), push (Expo adapter) and socket
  (`notification:new`), and an in-app `Notification` row. Channel failures are logged and retried
  independently; a missing channel is not an error.
- Push tokens: `registerPushToken`, `deactivatePushToken`; deactivate on the vendor's
  "device not registered" reply. Never put OTPs, codes, tokens or PINs in a push or a log. The OTP
  email is the one place an OTP is sent.
- Routes: `GET /notifications` (paginated), `POST /notifications/:id/read`.
- Templates (brand colour `#2f2fe4`): verification OTP, login OTP, password reset, PIN locked,
  withdrawal queued and completed, deletion link, support ticket updates.

## receipts

- `GET /receipts/:reference` returns the owner's receipt data for any transaction category (404 for
  anyone else's). Secrets (utility token, gift card code, eSIM activation data, ticket numbers) appear
  only here and in order views, decrypted for the owner.
- `renderReceiptPdf(userId, reference)`: branded PDF. A PNG is wanted for sharing on WhatsApp: produce it
  server-side only if you can do it with one small dependency, otherwise leave it to the client and say so.
  Ask for any new dependency through a shared commit.

## support

- `createTicket(userId, { type, message, transactionId?, flightBookingId? })` plus Telegram alert.
- User route `GET /support/tickets`; admin routes (role `KYC_SUPPORT` or higher) to list, assign and resolve with a reason (audit row).

## Done when

Fake email and push adapters make every test deterministic; the real SMTP adapter is exercised by one
test against a local mail catcher or skipped with a note. Handoff has the template list and shapes.
