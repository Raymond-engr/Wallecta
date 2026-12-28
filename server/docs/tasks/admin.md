# Task: admin (wave 4)

Area `admin`: the cross-cutting admin backend. Each module already owns its own admin routes
(wallet payouts, gift card rates, KYC review, support tickets). This area adds what belongs to no
module and ties it together. Owns `src/modules/admin/**` (except the `GET /config` route from
`platform-followups`), `prisma/schema/platform.prisma` changes for settings. Read every module's handoff first.

## Build (under `/api/v1/admin`, role-guarded, each write has an audit row with a reason)

- **Staff:** `SUPER_ADMIN` creates and disables staff users with `FINANCE_OPS` or `KYC_SUPPORT`
  roles; staff accounts must set a PIN and password before use.
- **Settings:** view and edit `SystemSetting` keys with a Zod schema per key (fees, limits, payout
  threshold, markups, FX pairs and spreads, referral rate, flight markups, card fees). Reject unknown keys and bad values.
- **Feature flags:** show the current four flags (from the environment). Changing them needs a
  restart in phase 1; add a runtime override only if the owner asks.
- **Users:** search, view, suspend and unsuspend (revokes sessions), unlock a PIN lock. No viewing of secrets.
- **Transactions:** search across categories, view with ledger entries, `needsReview` queue, retry a
  failed vendor order through the owning module's public function, refund through `refundTransaction`.
- **Webhooks:** list `WebhookEvent`, filter failed, replay one.
- **Vendor balances:** a scheduled job asks each provider for its balance and alerts Telegram under the
  configured threshold (extend the provider interfaces with `getBalance()` in a shared commit).
- **Analytics:** revenue from `profitSpreadNgn` by category and day (`Africa/Lagos`), volume, new
  users, pending queues. Read-only; the numbers are reconcilable to the ledger.
- **Audit log viewer.**

## Done when

Every role boundary is tested (a `KYC_SUPPORT` user cannot touch money); settings validation tested;
handoff lists all routes with their roles.

## Integration facts (wave 0 and 1 are merged)

- Already built elsewhere: wallet admin routes (`/admin/wallet`: payout queue, approve and reject, adjustments), support ticket queue
  (`/admin/support/tickets`), public `GET /config`. Do not rebuild them; link to them.
- The wallet exposes `ledgerCheck()` and `revenueCheck()` (see its handoff): surface their output in the admin overview.
- Pricing: edit `pricing.fx.*` and `pricing.markups.*` here; the settings schemas live in the platform-followups handoff.
- Roles: `SUPER_ADMIN`, `FINANCE_OPS`, `KYC_SUPPORT`. Staff accounts are created here.
