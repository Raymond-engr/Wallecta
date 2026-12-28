# Continue: wallet

Status: complete
Base commit: `021deb0` (`origin/staging`, with platform-followups and comms merged) · Last updated: 2026-12-17

## Start here

Order: platform-followups and comms are in. Apply identity, then `wallet.patch`, then `integration.patch`. If identity is not on `staging` yet it is
on `origin/server`. The wallet patch alone is complete on `staging`; `integration.patch` needs both.

Apply `wallet.patch` on top of `origin/staging` with `git am --keep-cr wallet.patch` (or `git apply` for the combined diff, which drops
the commit messages). Then `npm ci`, and run `npm run typecheck`, `npm run lint`, `npm run lint:selftest`, `npm run build` and `npm test`
with `TEST_DATABASE_URL` and `TEST_REDIS_URL` pointing at a migrated Postgres and a Redis, so the integration tests run. Then open
`docs/handoff/wallet.md`, apply its "Requests", and answer its "Open questions" (the fee and limit ones change real money).

If `identity` lands first and `git am` stops on `modules/__tests__/registry.test.ts`, keep both sides: that test must list `wallet` among the
modules with admin routes and workers, and must not list wallet functions among the stubs that reject.

## Remaining

- [ ] Run every Paystack flow in Paystack's test mode with a test key (L-03): checkout then `charge.success`; `GET /wallet/fund/verify`; a
      payout to a test account then `transfer.success`; a failed and a reversed transfer; a dedicated account and a payment into it;
      the transfer OTP setting. Done when each one ends in the state the handoff describes and `ledgerCheck()` returns nothing.
      Nothing in this patch has talked to Paystack.
- [ ] Add `PAYSTACK_WEBHOOK_SECRET` and verify `Paystack-Signature` in the webhooks verifier (handoff, Requests). Done when a webhook carrying
      only the new header is accepted and a stale or forged one is refused. Do this before the legacy header is switched off.
- [ ] Decide the money questions in the handoff (fees against Paystack's real charges, what the daily limit covers, Tier 1 to withdraw, deposits
      over the limit). Each is one `SystemSetting` or one line; none needs a migration.
- [ ] Apply `integration.patch` after identity and the wallet. Done when identity's `module-imports.test.ts` passes and
      `POST /api/v1/account/deletion-request` with a bad email answers 400 in the real app.
- [ ] Identity exports the user facts `wallet.accounts.ts` reads. Done when `wallet.accounts.ts` calls public `users` functions and no longer reads
      `User`. (`createWallet` at registration is already done in identity's patch.)
- [ ] Each selling module registers a status resolver for its category (`registerStatusResolver`) and sends `cost` with its debit. Done when the
      sweeper settles a `PROCESSING` order of that category in a test, and `revenueCheck()` is clean after a purchase.
- [ ] Set the Paystack webhook URL to `POST /api/webhooks/paystack` and turn off transfer confirmation (OTP) in the dashboard.

## Half-done

Nothing in the wallet is stubbed. These are decisions waiting on someone else:
- `wallet.accounts.ts` reads `User` directly (one file) until `users` exports the facts.
- A dedicated account is created with the customer's email, name and phone only. If Paystack asks for identity details for our business category,
  the adapter needs a BVN that only `kyc` holds.
- Referral bonuses are not taken back when the purchase that earned one is refunded.

## Gotchas

- **Test isolation.** The sweeper looks at every open transaction, so a test that runs it must start from an empty database (`truncateAll()` in
  `beforeEach`). `fileParallelism` is off, so files run one at a time, but a leftover `PROCESSING` row from an earlier test will be swept.
- **Scripting the fake.** `fakePayments.control.queueNext(...)` is consumed by the next call in the flow. A payout calls `createTransferRecipient`
  first and `transfer` second, so a pending transfer is `queueNext('success', 'pending')`, and a withdrawal through the route calls
  `resolveBankAccount` before both. Use `fakePayments.setPayment(reference, { channel, feeNgn, amount, status })` to say what a verify returns.
- **Redis is shared across test files.** A delayed `requery` job and the no-resolver alert key live in Redis. `jobs.test.ts` empties the two queues it
  uses; do the same in any test that starts the wallet workers.
- **Replays return the row as it is now**, not as it was. A caller of `reserveDebit` or `requestBankPayout` must look at `status` before
  doing anything else.
- **With a caller `tx`, the wallet sends no socket events.** Call `notifyWalletChange` after the commit.
- **Paystack transfer references are lowercase.** Ours are uppercase. `toTransferReference` lowercases, and `findPayout` in `wallet.webhooks.ts`
  looks the row up under both forms. A reference of your own that is not 16 to 50 characters of `[a-z0-9_-]` once lowercased cannot be sent,
  and the payout fails before any call.
- **The ledger cannot be edited.** To change a test balance, post a `creditNow` or `debitNow`; a direct `UPDATE ledger_entries` is refused by
  the trigger. Editing the cached balance directly (as `checks.test.ts` does) is how you provoke the integrity check.
- **A repeated 4xx is stored.** After `OTP_REQUIRED` or `OTP_INVALID` on `/wallet/withdraw`, the client must send a new Idempotency-Key.
- **Never use another module's export while a module loads.** `auth`, `users`, `wallet` and `notifications` import each other, so a value read at
  the top level of a file (a schema built from `auth`'s `emailSchema`, say) can be `undefined` depending on which module loads first, and
  nothing fails until a request arrives. Call across modules only inside functions, or wrap the lookup in `z.lazy`. The one top-level cross-module
  call the wallet makes is `registerReceiptSource`, which is safe because `receipts` imports no module. A quick way to find offenders is to walk the
  syntax tree of every file under `src/modules` for imports from sibling modules that are referenced outside any function.
