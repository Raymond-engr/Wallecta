# Handoff: Landing page (`/`)

Source: Figma file `QOO2CoD2JYMiHX3jEChfoX`, nodes `18:892` (light) and `18:956` (dark). Read `client/CONVENTIONS.md` first.
Components are in `client/src/components/landing/`. The theme lives in `client/src/lib/theme.ts` and `client/src/components/theme-toggle.tsx`.

## Done
- Navbar pill, hero copy and buttons, four feature badges, hero artwork and background glows, in light and dark from one markup.
- Dark mode: `dark` class on `<html>`, saved in `localStorage` as `wallecta-theme`, else the OS preference. An inline script in `<head>` applies it before paint, so there is no flash.
- Only the landing tokens change in dark. Auth and app pages stay light.
- Checked in a headless browser with the real Sora font and placeholder artwork. At 1440 the eyebrow (y=211), H1 (y=251), buttons (y=497), feature row (y=669) and every nav link x position match Figma. No sideways scroll at 15 widths from 320 to 1920; computed page, nav and heading colors match the tokens in both themes.
- Theme toggle (click, Space, reload) and the collapsed-menu open/close were exercised.

## Remaining
- Add the assets: `./fetch-landing-assets.sh` (see `client/public/images/ASSETS.md`). Layout was checked with placeholder art, so compare with the frames again once the real files are in.
- The frames contain only the hero. Sections below it (Products, How it works, About) are not designed yet.
- Nav links point at `#products`, `#how-it-works`, `#about`; "Explore Services" at `#services`. Replace when those sections exist.
- "Get Started" goes to `/signup`, "Log in" to `/login`.

## Confirm with the designer
- Dark "24/7 Support" label is `#FFE7E7`; the other three labels are white. I used white.
- Dark navbar "Get Started" is `#F1F1FD` on `#07074C` text; the hero "Get Started" is `#FFFFFF` on `#06064A`. Intended? Both are kept as in the frames.
- Dark outline buttons use a 0.5px white border; light uses a 1px brand border.
- The nav chevron is dark grey on navy in the dark frame, so it is nearly invisible. I let it follow the text color.
- The dark logo is 82px wide and sits 3px further left than the 76.5px light logo.
- Below 1280px the full navbar does not fit. The collapsed version (logo, toggle, Get Started, menu button) is my own.
- There is no mobile or tablet frame. Behavior below 1440px is described below.

## Differences from Figma
- Sun, moon, nav chevron, menu and close icons are lucide, not the Figma exports (`sun-medium`, `moon-02`, `eva:arrow-ios-downward-fill`). Their color follows the toggle state.
- The glows are CSS circles (`#2F2FE4`, 50% or 100% opacity, blur 100px or 400px; Figma's layer blur is twice the CSS value), not images.
- The right coin is the same image in both themes. Its dark tint is the glow drawn above it, as in the frame.
- From `lg` the H1 and artwork scale with the viewport (`min(5cqw, 72px)` for the H1) and are exact at 1440. Below `lg` the layout stacks. The feature row is 2 x 2 below 1440 so it never runs into the phone. The hero paragraph's line break after "data" only applies from 1440.
- The eyebrow is typed in normal case and uppercased with CSS.
- Added (not in the design): hover states, the white focus ring in dark mode, the collapsed navbar menu.
- The phone and both coins are the same files as the login panel (`public/images/auth/`), taken from the matching layers in these frames.
