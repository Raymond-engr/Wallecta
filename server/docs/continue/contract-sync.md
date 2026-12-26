# Continue: contract-sync

Status: in progress
Base commit: `7de3218` (`origin/staging`) · Last updated: 2026-12-24

## Start here

Add the **wallet** contract. Source: `docs/handoff/wallet.md`, sections "HTTP endpoints" (user and admin) and "Public interface" (for the
transaction and balance shapes). Follow the procedure in `docs/handoff/contract-sync.md`.

## Remaining, in order

- [ ] `client/src/contract/wallet.ts`: `GET /wallet` (balances as strings; label the bonus balance "Bonus (utilities only)" in the UI),
      transactions list and detail (every status the UI must draw: `PENDING`, `PENDING_MANUAL_PAYOUT`, `PROCESSING`, `SUCCESS`, `FAILED`, `REFUNDED`),
      fund initialize and verify, virtual account, banks, resolve account, withdraw (PIN, OTP above the limit, idempotency key), P2P.
      Compare with `client/src/lib/api-stubs.ts` and `client/src/types/api/wallet.ts` and extend `CONTRACT_WIRING.md`.
- [ ] `notifications.ts`, `receipts.ts`, `support.ts` from `docs/handoff/comms.md` (the `Receipt` shape, the PDF route, the `notification:new` payload).
- [ ] A short `realtime.md` in `client/src/contract/` with the socket events and payloads (`wallet:updated`, `transaction:updated`, `notification:new`, `card:otp`).
- [ ] After `integration-cleanup` merges: add `POST /auth/change-password` and `GET /referrals`, and delete them from "Not in the backend yet".
- [ ] When each module lands, add its contract: `bills`, `kyc`, `esims`, `giftcards` (phase 1), then `flights`, `cards`, `crypto`, `admin` (phase 2).
- [ ] Fold in the owner's answers to `DECISIONS.md` Q-01 to Q-17. Those that change shapes: Q-08 (pricing direction), Q-15 (a general `POST /support/tickets`).

## Phase-gated (do these only when the gate is open)

| Gate | Task |
|---|---|
| All phase 1 modules built (wallet, identity, comms, bills, kyc, esims, giftcards, admin) | **Conformance runner:** `client/scripts/verify-contract.ts` starts from a running server in fake mode (`PROVIDERS_MODE=fake`), calls every safe endpoint and validates the real response with the contract's `data` schema. Fix every drift on the side that is wrong. |
| Conformance runner is green for phase 1 | Frontend integration pass: replace stubs with the real API page by page; remove `src/lib/api-stubs.ts` entries as modules go live. |
| Phase 2 modules built (flights, cards, crypto) | Add their contracts and extend the runner. Crypto routes need `x-app-surface: web_main`. |
| Sandbox gate passed (`docs/DEPLOYMENT.md` section 6) and launch gates L-01 to L-05 closed or accepted | Final review of the whole backend against `ARCHITECTURE.md`, `DECISIONS.md` and the PRD, then go-live checklist. |

## Half-done

Nothing is half-written. `STATUS.md` lists wallet, notifications, receipts and support as "Next".

## Gotchas

- Agents' handoff tables are the source, but they can drift from the code. When a table and the route disagree, the code wins: run the route in a test and fix the contract and the handoff.
- Money is a string; never type an amount as `number` in a contract.
- `retryAfterSeconds` is always 60 and the API never reveals a cooldown; the page owns the timer.
- The contract must not import anything from the app (it is dependency-free apart from Zod).
