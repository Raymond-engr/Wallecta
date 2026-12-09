# Handoff: Settings page (`/settings`)

Source: Figma file `QOO2CoD2JYMiHX3jEChfoX`, node `40:831`. Read `client/CONVENTIONS.md` first. Components are in `client/src/components/settings/`.

## Done
- Every section in the frame: header, settings list, Account Information, Quick Actions. Responsive from 360px.
- The selected section lives in the URL (`/settings?section=security`), so the list items are links. An unknown value falls back to Account.
- No new assets and no shared files touched.
- Checked in a headless browser at 1440, 1280, 1024 and 390 px with fallback fonts: no sideways scroll, and the page is 1024px tall at 1440 like the frame. Compare again with the real Sora font.

## Remaining
- Not wired: Edit, the four quick actions (Log Out does not end the session).
- Only Account has a design. The other six sections show an invented "Coming soon." placeholder.
- All values are hardcoded sample data.

## Confirm with the designer
- Language and Help & Support use the same description as Privacy ("Data sharing, account visibility"). Probably copy-paste placeholders.
- The Appearance description says "Theme, Language, display", but Language is its own section.
- Log Out has the same blue circle and icon as the other actions. Should it look destructive?
- "Account type" shows a "Verified account" badge. Is that a type or a status?
- Email and phone here match the Personal Information tab on the profile page, not the profile summary card.

## Differences from Figma
- lucide icons instead of the Figma icons.
- Fixed: "visiblity", the double space in "Add or change  your number". The frame has two stacked copies of the title and of "Account Information"; each is rendered once.
- Eyebrow uses `font-menu` as `CONVENTIONS.md` asks (the frame has Sora SemiBold).
- Rows in the details table are an even 48px; the frame offsets some labels and values by a few px.
- Below `xl` the settings list scrolls sideways instead of stacking (the frame is desktop only).
- The settings list uses links with `aria-current`. `CONVENTIONS.md` says tabs use `aria-pressed`; this is navigation, so links fit better. The profile tabs use the ARIA tabs pattern instead. Pick one rule for both.
- Panels do not use `cn(card, ...)`. `cn(card, "rounded-3xl")` keeps both radius classes, because tailwind-merge does not know the custom `rounded-card`. `settings/styles.ts` and `profile/styles.ts` now hold the same panel string. Suggested fix: teach `cn` about the custom radii in `lib/utils.ts`, move `panel` to `lib/styles.ts`, and use it in both pages.
