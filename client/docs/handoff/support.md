# Support Revamp (`/support`)

**Status:** completed (static, no backend).
**Figma:** `75:1111` for the header, four original contact cards, FAQ and help card. WhatsApp is an addition.
**Files:** `src/app/(app)/support/page.tsx` and `src/components/support/*`.

## What changed

- **One screen.** `/support` is the only Help & Support screen. The settings list keeps a direct `Help & Support` shortcut to it, `/settings?section=help` redirects to `/support`, and the old `SectionPlaceholder` was removed. The Delete Account panel now links to `/support` too.
- **FAQ answers are real.** `data.ts` no longer uses a placeholder. The six answers come from the product rules in `FRONTEND_FIGMA_RECONCILIATION.md`: wallet funding, referrals, fees, gift-card delivery, security and rates. Product should sign off on the copy before launch.
- **WhatsApp is the fifth contact card.** It uses `supportWhatsAppLink` (`https://wa.me/<digits>`), opens in a new tab with `noopener noreferrer`, and shows the support phone. The card order is Live Chat, Email Us, WhatsApp, Call Us, Help Center.
- **Live Chat has a fallback.** `StartChatButton` still cannot open a real chat provider, so the toast now offers an `Open WhatsApp` action. Replace the handler when a provider is wired.
- **Five-card responsive layout.** One column on mobile, two from 560px of container width, three from 900px, five from 1080px. The 900–1079px layout uses a six-column grid with the fourth card starting at column 2, so the last two cards are centered instead of leaving a hole on the right.
- **Mobile cards are compact.** Below `sm`, the icon and title share a row, padding drops from the Figma 30/31px to 20px, the fixed 280px minimum height is removed, and every action is full width. From `sm` the cards return to the Figma stack and 280px minimum.
- **Help card is tighter on mobile.** The 120px icon becomes 96px, top/bottom padding drop, and the button is full width. The 440px minimum and Figma spacing return from `sm`.
- **FAQ polish.** The section has `scroll-mt-24` so `Browse FAQs` lands below the sticky topbar; the row buttons have a visible keyboard focus ring; one answer stays open at a time.
- **Readability.** Body copy uses `leading-[21px]` (1.31 for 16px text) and `text-pretty` on multi-line paragraphs.

## Layout contract

- `ContactCards` is a container-query grid, so column count follows the content area, not the viewport.
- Every `li` spans two of six columns at `@min-[900px]` and one of five at `@min-[1080px]`.
- The fourth card has `@min-[900px]:col-start-2` and `@min-[1080px]:col-start-auto`.
- Card actions are `w-full`; do not return to the old `w-48` fixed width, which overflowed the narrow five-up cards.

## Contacts to confirm

- Email: `support@wallecta.com`.
- Phone: `+2347084028447`.
- WhatsApp: same number, via `supportWhatsAppLink`. Confirm it is WhatsApp-enabled before launch.
- Live chat: no provider yet. The fallback toast is intentional.

## Verification

- Checked in the headless browser at 360, 390, 768, 1280 and 1440: no sideways scroll; 1 / 2 / 3+2 / 5 columns; the email address stays on one line in the five-up layout.
- FAQ opens and exposes the new answer text; Start Chat toast includes the WhatsApp action.
- `npm run typecheck`, `npm run lint`, `npm run build` pass.
- `npx --yes impeccable detect http://localhost:3000/support` reports 0 anti-patterns.

## Remaining

- Wire `StartChatButton` to the chosen chat provider and remove the fallback toast.
- Confirm the three contact details above.
- Product sign-off on the six FAQ answers.
- The old Figma-only handoff is `docs/handoff/support-page.md`; this file is the current source of truth for the revamp.
