# Handoff: Referrals (`/referrals`)

**Branch:** `dashboard-ui-revamp`
**Frame:** Figma `76:1636` (header, stats, link, steps, rewards). Added a compact activity panel.

## Done

- **Honest product copy (blocking fix).** Referrers now earn **0.5% of the platform margin** on a referred user's completed bill, eSIM, gift card or flight. The UI shortens this to "0.5% of the margin". The reward lands in a **bonus balance** that can pay for airtime, data, electricity and cable and **cannot be withdrawn to a bank**.
- **Signup bonus override.** Product keeps a **₦200 welcome bonus** for now. The amount lives in one place: `REFERRAL_SIGNUP_BONUS_NGN` in `src/components/referrals/constants.ts`, with a remove-later note. Remove the constant and its two copy uses when the decision changes.
- **Identity wired.** `referral-link.tsx` builds `https://wallecta.com/ref/<code>` from `useGetMeQuery` and falls back to `authSlice.user.referralCode` while the query is in flight. The copy interaction still lives in `copy-link-button.tsx`, which is disabled until a code exists and becomes full-width on mobile.
- **Stats wired.** `referral-stats.tsx` reads Total Referrals, Successful Signups and weekly deltas from `useGetReferralSummaryQuery`. "Total Earned" reads the live `bonusBalance` from `useGetWalletQuery` so it matches `/wallet` and `BalanceCard`, and carries a "Spend-only" pill.
- **Activity list.** `referral-activity.tsx` shows referred user, date, status and bonus earned. It shares the same referral query, so it needs no extra request.
- **Data layer.** Added `src/types/api/referrals.ts`, `getReferralSummary` in `src/store/api/walletApi.ts` (`GET /referrals`, tag `Referrals`) and `stubReferralSummary` in `src/lib/api-stubs.ts`.
- **Navigation.** `/referrals` stays as the last item in the desktop sidebar (`Referrals`) and as `Refer & Earn` in the mobile bottom bar, with one entry per surface. Dashboard `quick-actions.tsx` and airtime `refer-earn.tsx` still link to `/referrals`.
- **Responsive polish.** Stats form a two-column grid on mobile with "Total Earned" spanning the full width, then a three-column row from 840px of panel width. Rewards stay single-column on mobile. `whitespace-nowrap` on stat values was removed and padding shrinks below `sm`, so long balances do not overflow at 360px. Link field and Copy button stack cleanly on mobile. The link/steps `650 / 443` split starts at `xl` and both cards share the row height.
- **Verification.** `npm run typecheck`, `npm run lint`, `npm run build` and `npx impeccable detect http://localhost:3000/referrals`.

## Every copy change

| File | Before | After |
|---|---|---|
| `referral-header.tsx` | "Invite your friends and family to Wallecta. Get rewarded for every successful referral. The more you refer, the more you earn!" | Visible: "Invite friends and earn 0.5% of the margin as bonus credit." Tooltip (info icon): "Earn 0.5% of the margin when a friend you refer completes a bill, eSIM, gift card or flight. Bonus credit pays for airtime, data, electricity and cable. It cannot be withdrawn to a bank." plus "Your friend gets a ₦200 welcome bonus when they sign up." |
| `referral-link.tsx` | "Share your unique link with friends and earn rewards when they sign up and complete their first transaction." | "Share your unique link with friends. When they sign up and complete a bill, eSIM, gift card or flight, you earn 0.5% of the margin as bonus credit." |
| `referral-link.tsx` | Hard-coded `https://wallecta.com/ref/VIVIANVEREM` | Signed-in user's `referralCode`; placeholder "Loading your link..." until it resolves |
| `referral-steps.tsx` | "Share your referral link" / "Your friend signs up" / "They make a transaction" / "You both get rewarded" | "Share your referral link" / "Your friend signs up and gets a ₦200 welcome bonus" / "They complete a bill, eSIM, gift card or flight" / "You earn 0.5% of the margin as bonus credit" |
| `rewards.tsx` ("For You") | "Get up to 100% Commission per successful referral." | "Earn 0.5% of the margin when your friend completes a bill, eSIM, gift card or flight." |
| `rewards.tsx` ("For Your friend") | "Get a special welcome bonus on signup" | "Get a ₦200 welcome bonus when they sign up." |
| `rewards.tsx` ("No Limit") | "Refer as many people as you want and keep earning." | "Refer as many people as you want and keep earning. Bonus credit is spend-only and cannot be withdrawn." |
| `referral-stats.tsx` | "Total Earned" amount hard-coded `₦8,500` | Live `bonusBalance`, with a "Spend-only" pill beside the label |
| `airtime/refer-earn.tsx` | "Get up to 10% commission on every successful referral" | "Earn 0.5% of the margin as bonus credit when a friend you refer transacts" |

Typos fixed while touching the files: the Figma strings "Your  Referral Link" (double space) and "Share you unique link" are gone.

## Differences from Figma

- **Header tooltip.** Figma has one long intro paragraph plus a "Referrals" eyebrow. The eyebrow was removed, the page keeps a single short line, and the reward mechanics, spend-only rule and ₦200 signup bonus sit behind a single info glyph that opens on click and closes on Escape or outside click.
- **New activity panel.** Figma has no referral ledger. Added a compact "Referral Activity" panel below Rewards so the page shows proof of earnings.
- **Stats content.** Values are API-backed. The "Total Earned" card uses the wallet's spend-only bonus balance and adds a "Spend-only" pill, which is not in Figma.
- **Steps text wraps.** The real flow needs longer lines, so step text is `12px` (was `10px`) and the connector spans a variable-height row. The Figma layout and numbered badges are unchanged.
- **Loading states.** Stat values and weekly deltas use surface-coloured skeletons. The link field shows a loading placeholder until the code arrives.
- **Copy button.** Full-width under the input on mobile, fixed `120px` from `sm`.
- **Padding.** Stats cards, link panel and steps panel use tighter horizontal padding below `sm` to keep 360px wall-to-wall without clipping.

## Remaining / questions

- **Backend contract is still a stub.** `GET /referrals` and the `ReferralSummary` shape in `src/types/api/referrals.ts` are guesses. They are noted in `client/FRONTEND_PROGRESS.md`; replace the stub path and shape when the contract lands. Activity is included in that stub rather than invented per screen.
- **Signup bonus docs.** The reconciliation doc previously said "There is no signup bonus". Its `/referrals` row is now flagged and updated to the ₦200 override. If product drops the bonus, remove `REFERRAL_SIGNUP_BONUS_NGN` and restore that wording.
- **Designer:** confirm the shortened "0.5% of the margin" wording is acceptable in customer-facing copy, and whether "Total Earned" should be renamed "Bonus Balance".
- **Designer:** confirm the referral URL shape (`https://wallecta.com/ref/<code>`) and whether a branded short domain is preferred.
- **Designer:** approve the added activity panel and status labels (`Signed up`, `Rewarded`, `Pending`).
- **No sister-platform copy or `isCompanion` gate** was added, per Section 3.9 and the task scope.
