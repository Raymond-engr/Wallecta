# Continue: identity

Status: complete
Base commit: `021deb0` (`origin/staging`) · Last updated: 2026-12-17

## Start here

Apply `identity.patch` on top of `origin/staging` (`git am --keep-cr` keeps the commit messages; `git apply` takes the combined diff). Run `npm ci`, `npm run typecheck`, `npm run lint`, `npm run lint:selftest`, `npm run build` and `npm test` with `TEST_DATABASE_URL` and `TEST_REDIS_URL` set against a migrated database, so the integration tests run. Then open `docs/handoff/identity.md` and answer its "Open questions".

## Remaining

- [ ] The integrator applies the "Requests" in the handoff to files this task does not own (common otp and templates, notifications, kyc, wallet, CONTRACTS, DECISIONS, the frontend contract).
- [ ] After wallet merges, run `npm test` again. The identity tests replace wallet with a full mock, so nothing should change, but `module-imports.test.ts` loads the real wallet module and must still pass.
- [ ] After `PIN_RESET` and `PHONE_CHANGE` exist as OTP purposes, delete `FLOW_COPY`, the `flow` argument of `sendOtpEmail` and `PIN_RECOVERY_PURPOSE`. Done when `renderOtpEmail` is the only OTP wording.
- [ ] Send one real OTP email and one deletion link through the SMTP provider and open them in a mail client.
- [ ] Decide Open question 2 (unverified accounts that hold an email) before launch.

## Half-done

- Deletion scrubs only what identity owns. Push tokens, notification text and KYC rows keep the old user id until notifications and kyc add a hook (Request 3).
- The review reset restores the balance but cannot remove the sample transactions a reviewer created (Open question 4).

## Gotchas

- **Files other tasks also edit.** `modules/__tests__/registry.test.ts`: identity adds `users` to the list of modules with workers (before `notifications`, the registry order) and drops three `users` stub calls. Keep every side if wallet edits the same lines.
- **Mock `wallet` and `notifications` fully in tests**, never with `importOriginal`: the modules import each other, and a partial mock loads a second unmocked copy of `users`.
- **Test users from `createUser` have phone numbers that fail `phoneSchema`.** Set a real one (`newPhone()` in `tests/helpers/identity.ts`) before sending it through an endpoint.
- **A second email code for the same purpose inside 60 seconds is not sent.** Tests that need two codes call `clearOtpCooldown`.
- **Rate-limit tests use a new address each** (`freshIp()`); the per-user ones use a new user. Reusing either makes a test pass once and fail on the next run.
- **`deleteUsers()` truncates the whole test database.** Create anything a test needs inside the test, not in a shared `beforeAll` of another file.
- **`ROTATE_SCRIPT` is one atomic Lua script.** Splitting it makes parallel refreshes revoke sessions by mistake.
- **ESLint caps files at 300 lines** (warning, and the gate uses `--max-warnings=0`); the identity tests are split for that reason.
- The sandbox's Postgres and Redis stop between steps; check them before blaming a test.
