# Continue: comms

Status: complete
Base commit: `64a7465` (`origin/staging`) · Last updated: 2026-12-16

## Start here

Apply `comms.patch` on top of `origin/staging` (`git am --keep-cr`, or `git apply` for the combined diff). If wallet or identity landed first and a file conflicts, see Gotchas. Then run `npm ci`, `npm run typecheck`, `npm run lint`, `npm run lint:selftest`, `npm run build` and `npm test`, with `TEST_DATABASE_URL` and `TEST_REDIS_URL` set against a migrated database so the integration tests run. Then open `docs/handoff/comms.md` and answer its "Open questions".

## Remaining

- [ ] Send one real push through the Expo adapter from a device build and confirm the device receives it. Done when a token from a real phone gets a `status: ok` ticket.
- [ ] Decide on push receipts (handoff, Open question 1). If yes: record each ticket id with its token in Redis in `deliverPush`, add a recurring job that calls `POST https://exp.host/--/api/v2/push/getReceipts` 15 minutes later, and pass `DeviceNotRegistered` to `deactivatePushToken`. Done when a token that Expo reports gone in a receipt is inactive.
- [ ] The integrator applies the "Requests" in the handoff to files this task does not own (identity, wallet, bills, giftcards, esims, flights, CONTRACTS, the frontend contract).
- [ ] Look at one OTP email and one notification email in a real mail client or a mail catcher (Mailpit) with `SMTP_*` pointed at it.
- [ ] After wallet exports `getTransactionByReference`, replace the body of `modules/receipts/receipts.transaction.ts` and delete its ownership-exception comment.
- [ ] After flights exports an ownership check, replace `assertOwnsFlightBooking` in `modules/support/support.service.ts`.

## Half-done

- `receipts.transaction.ts` reads `Transaction` directly (one function, safe columns only) until wallet has a lookup by reference.
- `assertOwnsFlightBooking` reads `FlightBooking` directly until flights exports an ownership check.
- Notifications reads `isReviewSandbox` from `getUserContact` through an optional cast; it is `undefined` (treated as false) until identity adds it to `UserContact`.
- No receipt sources are registered yet: until bills, giftcards, esims, flights and wallet register theirs, a receipt has only the common part and no secrets.

## Gotchas

- **Files other tasks also edit.** `modules/__tests__/registry.test.ts` (one line per module that gains admin routes or workers) and `followup-stubs.test.ts`. If `git apply` fails there, keep both sides: the registry test must list `support` among admin routes and `notifications` among workers.
- **Integration tests share one Redis.** Tests elsewhere (the PIN lock ones) leave `notifications:send` jobs waiting, and a worker started in a test will deliver them. `notifications.worker.test.ts` empties the queue first; do the same in any test that starts that worker.
- **Job ids in tests must be unique per run.** The finished-channel record lives in Redis for 24 hours, so a fixed job id in a test passes once and fails on the next run.
- **`deleteUsers()` truncates the whole test database** (platform-followups). Rows a test needs after the file boundary must be created in `beforeAll`.
- **The PDF writer is Latin-1 and has no naira glyph.** Anything outside Latin-1 prints as `?`. Keep amounts as `NGN 1,500.00`.
- **Do not add a `socket` channel to `NotificationChannel`** for this: `in_app` already means row plus event.
- **ESLint caps files at 300 lines** (warning); the support and receipts tests are split for that reason.
- The sandbox's Postgres and Redis can stop between steps; check them before blaming a test.
