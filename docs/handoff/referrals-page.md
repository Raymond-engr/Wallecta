# Handoff: Referrals page (`/referrals`)

Source: Figma file `QOO2CoD2JYMiHX3jEChfoX`, node `76:1636`. Read `CONTINUE.md` and `client/CONVENTIONS.md` first.
Uses the shared `(app)` shell: the sidebar, search bar and avatar in the frame are `AppShell`, and the "Referrals"
nav item (`/referrals`) lights up by itself.

## Done
- Page `src/app/(app)/referrals/page.tsx` and 6 components + `styles.ts` in `client/src/components/referrals/`:
  `referral-header`, `referral-stats`, `referral-link`, `copy-link-button` (the only client file), `referral-steps`, `rewards`.
- Copy button writes the link to the clipboard, shows "Copied" for 2s and a sonner toast; a failed copy shows an error toast.
- Responsive. The stats and rewards panels are `@container`s: cards stack below 840 / 880px of panel width, share a row
  up to 1040px, and use the design's fixed sizes above that. The link and steps panels sit side by side from `xl`.
- Checked in headless Chromium at 1440, 1280, 1024, 390 and 360px with the real Sora, Manrope and Space Grotesk files
  (loaded through `@fontsource` in a throwaway copy, not committed): no horizontal overflow, the page is 1024px tall at
  1440 like the frame, and panel positions are within about 1px of Figma. `typecheck` and `lint` pass.
- `next build` could not run as-is in the sandbox (no Google Fonts). It passed in the same throwaway copy, and `/referrals`
  prerenders.

## Remaining
- **Run `./fetch-referral-assets.sh`** from the repo root. Until then the Total Referrals and Total Earned icons are broken
  images (`public/images/referrals/user-group.svg`, `money-bag.svg`; rows are in `client/public/images/ASSETS.md`).
- All numbers and the referral link are hardcoded sample data (comments in the files). Replace with API data and add
  `src/services/referrals.ts` when the server exists. Build the link from the signed-in user's code.
- Check the Naira sign. The root layout loads Sora with `subsets: ["latin"]`, and the sign (U+20A6) is most likely in
  Sora's `latin-ext` subset, so `₦8,500` may render in a fallback font. Not verified here (the throwaway copy loaded every
  subset). If it falls back, add `"latin-ext"` in `src/app/layout.tsx` (shared file: tell the other developer).
- A pixel comparison against Figma with the real `next/font` build is still open.
- Panels now exist in three slightly different forms (`crypto/hero.tsx`, `profile/styles.ts`, `referrals/styles.ts`).
  Worth one shared `panel` in `lib/styles.ts` later. Note `tailwind-merge` does not know `rounded-card`, so a shared
  `panel` should not be built as `cn(card, "rounded-3xl ...")`.

## Differences from Figma
- Icons: lucide for link, check, user, user-plus, infinity, copy and the up arrow (`strokeWidth` 1.25 at 48px to match the
  Figma weight). Only the 3-person group and the money bag are exported SVGs, because lucide has no close match.
- Typos fixed: "Your  Referral Link" (double space), "Share you unique link", "Your both get rewarded" (now "You both get
  rewarded"), and the link `https//wallecta.com//ref/VIVIANVEREM` (now `https://wallecta.com/ref/VIVIANVEREM`, since the user
  copies it). The double spaces in "3  this week" and "₦2,000  this week" are single.
- The three reward cards use slightly different offsets in Figma (badge left 17.5 / 17.5 / 24.5, text left 95.5 / 94.5 /
  98.5, title tops 38.5 / 41.5 / 39.5). They are normalised to the first card. Description widths are kept per card so the
  lines break where Figma's do.
- At 1440 the reward cards are left-aligned like the frame (45.5px left, 133.5px right).
- Panel shadow is `10px 10px 10px 0 rgba(0,0,0,.02)` as in Figma; the shared `card` blur is 5px, so this page has its own
  `panel` class (`referrals/styles.ts`).
- Eyebrow "Referrals" is Sora semibold (as in this frame and in the profile page), not `font-menu` from CONVENTIONS.
- The frame has six "Line 51..." dividers (626px, 5% brand). They sit behind the cards and are not visible, so they are not built.
- The paragraph under "Refer & Earn" sits directly on the stats panel, as in the design (2px between the line boxes).
- The shell's content column is 1106px wide at 1440; the frame's is 1109px.
- Chrome draws the 0.5px borders as 1px at 1x display density, so panels measure 1px taller than in Figma. Same on every page.
- Invented (not in Figma): copy-button hover colour (`brand-hover`), the "Copied" state, toast copy, the focus ring on the link field.

## Confirm with the designer
- "For Your friend" mixes title case ("For You", "No Limit"). Copied as designed.
- The link field text is 40% navy on a 5% brand tint, which is low contrast for something people copy.
- Is there a fourth rewards card? The row has 133px of empty space on the right.
- Deltas ("3 this week"): what shows when there is no gain this week, or a drop?
