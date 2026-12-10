# Decisions

## Adopted (differs from, or fills a gap in, the PRD)

| # | Decision | Why |
|---|---|---|
| D-02 | A vendor timeout means `PROCESSING` and a re-query, never an automatic refund (PRD 2.1 says auto-refund). | The vendor may have delivered. Refunding then loses the money twice. |
| D-03 | Review sandbox accounts use fake providers only and cannot transfer to or from normal accounts. | A shared reviewer login with ₦250,000 must not be able to spend or move real money. |
| D-04 | A finished idempotency key replays the stored response; `409` is only for one still running. | PRD says both `409` and "returns cached response". |
| D-05 | Crypto routes allow only `web_main` (allowlist), not "block companion and mobile". | A missing header must not open them. |
| D-06 | Money in JSON is a decimal string. | No float rounding. The web client must follow. |
| D-07 | Handover notes live in `docs/handoff/` and `docs/continue/` per area, not one `BACKEND_PROGRESS.md`. | One shared file conflicts on every parallel patch. |
| D-08 | Extra tables beyond the PRD (holds, withdrawals, idempotency, audit, settings, support, push tokens, bill orders) and `PENDING_MANUAL_PAYOUT`, `direction`, `needsReview` on transactions. | The PRD's flows need them. |
| D-09 | Node 24 LTS instead of 20. | Node 20 is end of life. |

## Open: the owner decides

| # | Question | Recommended default | Needed before |
|---|---|---|---|
| D-01 | Can money funded by **card** be withdrawn? With the PRD as written, a stolen card can fund a wallet and cash out by withdrawal, P2P or crypto. | No. Card funding goes to `restricted`: usable for bills, airtime, eSIMs and flights; not for withdrawal, P2P, crypto, buying gift cards or funding virtual cards. Bank transfer and USSD funding go to `available`. The column already exists, so either answer needs no migration. | `wallet` |
| D-10 | The web signup form sends `name`, email, password. The PRD API needs `firstName`, `lastName`, `username`, `phone`. | Change the web form. | `auth` |
| D-11 | Tier 0 "fund up to ₦50,000": per day or lifetime? | Per day; Tier 0 buys airtime and data only. Keep limits in `SystemSetting`. | `wallet` |
| D-12 | Are the vendor capabilities real? Not yet checked, above all VTU.ng gift card buy and sell-back, and Yellow Card sending BTC and SOL to a user's own wallet. | Verify against vendor docs before assigning those modules. | `giftcards`, `crypto` |
| D-13 | Referral bonus is "0.5% of the platform margin" (₦20 on a ₦4,000 margin). Intended? | Keep as written, configurable. | `wallet` |
| D-14 | Where do KYC documents and selfies live? | Private object storage with short-lived signed URLs, never the API server's disk. | `kyc` |
