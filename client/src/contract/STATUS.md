# Contract status

Updated by the backend developer. "Built" means the server code is merged and tested; "Contract"
means the shapes are in this folder.

| Module | Backend | Contract | File |
|---|---|---|---|
| auth | Built | Done | `auth.ts` |
| users (profile, lookup, push token, beneficiaries) | Built | Done | `users.ts` |
| account (delete, email-link delete) | Built | Done | `account.ts` |
| config (public feature flags) | Built | Done | `config.ts` |
| wallet (balances, funding, withdrawals, P2P, transactions) | Built | **Next** | |
| notifications, receipts, support | Built | **Next** | |
| bills (airtime, data, electricity, cable, betting, exam pins) | Not started | Waiting | |
| kyc | Not started | Waiting | |
| esims | Not started | Waiting | |
| giftcards | Not started | Waiting | |
| flights | Not started | Waiting | |
| cards | Not started | Waiting | |
| crypto | Not started | Waiting | |
| admin | Not started | Waiting | |

Not in the backend yet (the frontend stubs for these stay as they are): `POST /auth/change-password`
(signed-in password change), `GET /referrals` (referral summary), profile `location`, user
preferences. See `client/docs/CONTRACT_WIRING.md`, section 5.
