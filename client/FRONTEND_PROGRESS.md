# Frontend progress

## Stubs awaiting a backend contract

- **Referrals (`/referrals`):** `GET /referrals` and `ReferralSummary` in `src/types/api/referrals.ts` are frontend guesses. The realistic sample data and the compact activity list live in one place, `stubReferralSummary` in `src/lib/api-stubs.ts`. Replace the path, shape and stub when the reference contract lands. Lifetime earnings are intentionally not in the shape: "Total Earned" reads `bonusBalance` from `/wallet`.
- **Signup bonus:** `REFERRAL_SIGNUP_BONUS_NGN` (`src/components/referrals/constants.ts`) is a product override set to ₦200. Remove it when product decides to drop the signup bonus.
