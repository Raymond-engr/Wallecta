# Handoff: Support page (`/support`)

Source: Figma file `QOO2CoD2JYMiHX3jEChfoX`, node `75:1111`. Read `client/CONVENTIONS.md` first. Components are in `client/src/components/support/`.

## Done
- Every section in the frame: header, four contact cards (Live Chat, Email Us, Call Us, Help Center), the FAQ and the "Still need Help?" card. Responsive from 360px.
- The sidebar and top bar in the frame are not rebuilt: `AppShell` already provides them, and `/support` is already in its menu.
- The FAQ is an accordion: one answer open at a time, buttons with `aria-expanded` and `aria-controls`, keyboard works.
- Email and phone are real `mailto:` and `tel:` links. "Browse FAQs" scrolls to the FAQ (`#faq`). "Contact Support" opens a `mailto:`.
- The four cards sit in one row when the content area is 1080px wide or more (the frame, 1106px). Below that they go 2 by 2, then 1 column, so the email address never gets cut. The FAQ and help card sit side by side from `xl`.
- No new image assets: icons are lucide and the circles are CSS. No shared file was edited except `components/ui/button.tsx`, in its own commit (see below).
- Checked in a headless browser with the real Sora, Manrope and Space Grotesk fonts at 1440, 1280, 1024 and 390px: no sideways scroll; at 1440 the heading is at y=128, the cards at y=255 (280px tall), the FAQ at y=555 (439px tall) and the FAQ rows are 56px, as in the frame. `npm run typecheck`, `npm run lint` and `npm run build` pass.

## Remaining
- **Start Chat** only shows a "Live chat is coming soon." toast. Wire it to the chat provider.
- **FAQ answers are placeholders.** The frame has the questions only. Real copy goes in `components/support/data.ts` (`faqs`).
- Email and phone come from the frame (`support@wallecta.com`, `+2347084028447`), kept in `data.ts`. Confirm they are the real ones.

## Confirm with the designer
- The Start Chat button has a `users` icon at the bottom right corner, partly cut off by the button edge (x 165, y 33 in a 48px button). It looks misplaced. I used the same trailing arrow as the other three buttons. Which icon is meant?
- FAQ answers (above).
- "Still need Help?" has a capital H while the other titles are title case too ("Live Chat", "Help Center"). Kept as designed.
- Live Chat says "available 24/7". Kept as designed.

## Differences from Figma
- lucide icons instead of the Figma icons (same choice as the settings page).
- Fixed: the double space in "Get  in touch", "is my account secure?" (now "Is my account secure?") and "Are rates display on the site?" (now "Are rates displayed on the site?").
- Eyebrow uses `font-menu` as `CONVENTIONS.md` asks (the frame has Sora SemiBold).
- Line breaks inside paragraphs are natural wraps, not the manual breaks of the frame. The help card text wraps after "assist" instead of after "you with any other".
- Card paddings are even (30px left, 16px right). The frame has the Email card text 3px further left than the other cards, which looks like a slip.
- The 0.5px borders show as 1px on 1x screens (browser rounding). They are 0.5px on retina screens.
- Paragraph line height is 20px (`leading-5`). Figma "normal" for Sora gives 20.16px in Figma and 21px in the browser.
- The frame is 1100px wide for the cards; the content area at 1440px is 1106px, so cards are 261.5px instead of 260px.
- Panels are not built on `card` (12px and 24px radii, brand border). `support/styles.ts` holds the three panel strings. This is the same `rounded-card` / tailwind-merge issue noted in `settings-page.md`.

## Shared file touched
- `components/ui/button.tsx`: added the `soft` variant and the `compact` (48px) size, as `CONVENTIONS.md` asks for the first app page that needs a compact button. Nothing existing changed. It is its own commit so it can be dropped or merged on its own if the other person edits the file.

## Suggested follow-ups
- `support-header.tsx` and `settings-header.tsx` are the same stack (eyebrow, h1, paragraph). A shared `PageHeader` in `components/app/` would remove the copy.
