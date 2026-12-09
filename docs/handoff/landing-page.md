# Handoff: Landing page (`/`)

Source: Figma file `QOO2CoD2JYMiHX3jEChfoX`. Hero: `18:892` (light) and `18:956` (dark). "Our services" section: `50:5134` (light) and `50:5104` (dark). Read `client/CONVENTIONS.md` first.
Components are in `client/src/components/landing/`. The theme lives in `client/src/lib/theme.ts` and `client/src/components/theme-toggle.tsx`.

## Done
- Navbar pill, hero copy and buttons, four feature badges, hero artwork and background glows, in light and dark from one markup.
- Dark mode: `dark` class on `<html>`, saved in `localStorage` as `wallecta-theme`, else the OS preference. An inline script in `<head>` applies it before paint, so there is no flash.
- Only the landing tokens change in dark. Auth and app pages stay light.
- Checked in a headless browser with the real Sora font and placeholder artwork. At 1440 the eyebrow (y=211), H1 (y=251), buttons (y=497), feature row (y=669) and every nav link x position match Figma. No sideways scroll at 15 widths from 320 to 1920; computed page, nav and heading colors match the tokens in both themes.
- Theme toggle (click, Space, reload) and the collapsed-menu open/close were exercised.
- **Our services section** (`services.tsx`, `service-card.tsx`): eyebrow, heading, intro, "View all Services" link and three cards (Trade Gift Cards, Buy & Sell Crypto, Airtime and Data), light and dark from one markup. Section id is `services`, so the hero's "Explore Services" button now lands on it.
- Checked in a headless browser with the real Sora font and the real gift-card and coin art (airtime art was a placeholder). At 1440 every x/y in both frames matches: eyebrow y=112, heading y=145, intro y=261, cards y=366 (x=120, 527, 934), card titles y=268, body y=312, CTA arrows y=459, section height 1024. The hero measurements above are unchanged. No sideways scroll at 360, 390, 768, 1024, 1280, 1440 and 1920 in both themes.

## Remaining
- Add the assets: `./fetch-services-assets.sh` for the airtime art, and `./fetch-landing-assets.sh` if the hero art is still missing (see `client/public/images/ASSETS.md`). Compare with the frames again once the real files are in.
- Sections below Services (Products, How it works, About) and a footer are not designed yet.
- Nav links still point at `#products`, `#how-it-works`, `#about`. "Products" may belong on `#services`; ask the designer.
- Card links go to the app routes `/gift-cards`, `/crypto` and `/airtime`. There is no auth guard yet, and `/airtime` may not exist until the other branch lands. Route through `/login` once the guard exists.
- "View all Services" has no destination in the design; it points at `/signup` with a TODO.
- The hero keeps its own `<main id="main">` and Services is a labelled `<section>` after it. When more sections arrive, wrap them all in one `<main>`.
- "Get Started" goes to `/signup`, "Log in" to `/login`.

## Confirm with the designer
- Services copy is placeholder: all three cards repeat the gift-card text ("Sell your gifts cards and recieve a competitive rates...") and all three CTAs read "Trade Gift Cards". I kept the body text (typo-fixed) and gave each CTA its own label (Trade Gift Cards, Trade Crypto, Buy Airtime and Data) because a link must say where it goes. Real copy is needed for the crypto and airtime cards.
- The Trade Gift Cards title sits 4px lower than the other two titles (y 272 vs 268), and its art is 12px right and 16px lower in the dark frame than in the light one. Titles are aligned at 268 in both themes; the art offset is kept per theme.
- Light services background is `#fafbff` ("cleanest-bg"), the hero's is `#f7f8ff`, so there is a faint band at the seam. Intended?
- Light cards have no border; dark cards have a 1px brand border. Both have the same blue shadow.
- Dark frame has a bottom-left glow ("Ellipse 29", 864px, layer blur 800); light has none.
- Dark "24/7 Support" label is `#FFE7E7`; the other three labels are white. I used white.
- Dark navbar "Get Started" is `#F1F1FD` on `#07074C` text; the hero "Get Started" is `#FFFFFF` on `#06064A`. Intended? Both are kept as in the frames.
- Dark outline buttons use a 0.5px white border; light uses a 1px brand border.
- The nav chevron is dark grey on navy in the dark frame, so it is nearly invisible. I let it follow the text color.
- The dark logo is 82px wide and sits 3px further left than the 76.5px light logo.
- Below 1280px the full navbar does not fit. The collapsed version (logo, toggle, Get Started, menu button) is my own.
- There is no mobile or tablet frame. Behavior below 1440px is described below.

## Differences from Figma
- Services: arrows are lucide `ArrowRight` (1.5 stroke), not the rotated `ic:twotone-arrow-downward` exports. They follow the text colour, which matches the frames (dark card arrows `#B9B9F8`, dark link arrow `#8E8EF4`, light `#2F2FE4`).
- Services copy fixes: "gifts cards" to "gift cards", "recieve" to "receive", "a competitive rates" to "a competitive rate"; the intro ("From trading gifts cards buy and sell crypto, and purchase and purchase airtime and data...") is rewritten as "Trade gift cards, buy and sell crypto, and purchase airtime and data, all from one digital platform." to match the hero wording. The eyebrow is typed in normal case and uppercased with CSS.
- Services layout: three columns from `lg`, stacked and centred below it (cards max 387px wide). The heading scales with the viewport from `lg` like the hero H1. Card artwork and side padding are in `cqw` of the card (385px inner width), so they shrink with the column. Card text wraps naturally at 300px, which gives Figma's three-line breaks.
- Services paragraphs use a 20px line height (Figma "Body Text"), not `normal`, so heights match the frame.
- The glow is a CSS circle like the hero's (brand, blur 400px).
- Added (not in the design): the whole card is clickable, the arrow nudges right on hover, and a focus outline follows the card.
- Sun, moon, nav chevron, menu and close icons are lucide, not the Figma exports (`sun-medium`, `moon-02`, `eva:arrow-ios-downward-fill`). Their color follows the toggle state.
- The glows are CSS circles (`#2F2FE4`, 50% or 100% opacity, blur 100px or 400px; Figma's layer blur is twice the CSS value), not images.
- The right coin is the same image in both themes. Its dark tint is the glow drawn above it, as in the frame.
- From `lg` the H1 and artwork scale with the viewport (`min(5cqw, 72px)` for the H1) and are exact at 1440. Below `lg` the layout stacks. The feature row is 2 x 2 below 1440 so it never runs into the phone. The hero paragraph's line break after "data" only applies from 1440.
- The eyebrow is typed in normal case and uppercased with CSS.
- Added (not in the design): hover states, the white focus ring in dark mode, the collapsed navbar menu.
- The phone and both coins are the same files as the login panel (`public/images/auth/`), taken from the matching layers in these frames.
