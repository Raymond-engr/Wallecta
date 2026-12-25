# Task: integration-cleanup (wave 1.5)

Area `integration-cleanup`. The wave 1 agents each left requests for files they did not own, and the
frontend comparison found backend gaps. One model closes them. Owns small, listed edits across
`src/modules/{users,auth,wallet,notifications,receipts}`, `src/common/{otp,templates}`, the Paystack verifier and the shared docs it names.

Read `tasks/README.md` first, then `docs/handoff/{identity,wallet,comms,platform-followups}.md`
(their "Requests" and "Open questions" are the source of this list).

## Build

1. **OTP purposes** (identity request 1): add `PIN_RESET` and `PHONE_CHANGE` to `OtpPurpose`, their wording
   to `renderOtpEmail`, then delete identity's `FLOW_COPY`, the `flow` argument of `sendOtpEmail` and `PIN_RECOVERY_PURPOSE`.
2. **`UserContact.isReviewSandbox`** is now returned by identity: drop the optional cast in notifications.
3. **Account deletion scrub** (identity request 3): notifications (push tokens, notification text) and, when it
   exists, kyc expose a function that `users` calls when an account is deleted. Add the call and tests.
4. **`wallet.accounts.ts` reads `User` directly.** Have `users` export the facts it needs (kyc tier, review flag,
   suspended, deleted, `referredById`, role, display name by id) and make the wallet call them.
5. **Cycle between `receipts` and `wallet`** (wallet request, comms request 2): make `getTransactionByReference`
   the only path receipts uses, without creating an import cycle; document the choice.
6. **Paystack signature** (wallet request): add the optional `PAYSTACK_WEBHOOK_SECRET` to the env schema and
   `.env.example`, and accept the new `Paystack-Signature` header (timestamp and 300 second tolerance) next to the old one.
7. **Frontend gaps:** `POST /auth/change-password` (signed in; current password, new password, ends the other
   sessions, rate limited, needs `x-device-id` trust unchanged) and `GET /referrals` (code, number invited, number who
   transacted, bonus earned and spent from the ledger; paginated list of referred first names and dates, no contact details).
8. **Docs:** amend `ARCHITECTURE.md` 4.4 only if the owner approves cycles that are made inside functions at call
   time (see `DECISIONS.md` open items). Update the handoffs of every area you touched.

## Done when

Checks pass with the integration tests running; each touched handoff and continue note is current; the new routes have full
request and response tables in the handoff (the integrator copies them into the frontend contract).
