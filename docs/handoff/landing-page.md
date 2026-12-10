# Handoff: Landing page (`/`)

Source: Figma file `QOO2CoD2JYMiHX3jEChfoX`. Hero: `18:892` (light) and `18:956` (dark). "Our services" section: `50:5134` (light) and `50:5104` (dark). "How Wallecta works" section: `53:5247` (light) and `53:5167` (dark). Figures and testimonials section: `54:5413` (light) and `54:5326` (dark). Call-to-action banner and footer: `65:333` (light) and `64:148` (dark). **Mobile (402px, dark only, whole page): `65:357`.** Read `client/CONVENTIONS.md` first.
Components are in `client/src/components/landing/`. The theme lives in `client/src/lib/theme.ts` and `client/src/components/theme-toggle.tsx`.

## Done
- Navbar pill, hero copy and buttons, four feature badges, hero artwork and background glows, in light and dark from one markup.
- Dark mode: `dark` class on `<html>`, saved in `localStorage` as `wallecta-theme`, else the OS preference. An inline script in `<head>` applies it before paint, so there is no flash.
- Only the landing tokens change in dark. Auth and app pages stay light.
- Checked in a headless browser with the real Sora font and placeholder artwork. At 1440 the eyebrow (y=211), H1 (y=251), buttons (y=497), feature row (y=669) and every nav link x position match Figma. No sideways scroll at 15 widths from 320 to 1920; computed page, nav and heading colors match the tokens in both themes.
- Theme toggle (click, Space, reload) and the collapsed-menu open/close were exercised.
- **Our services section** (`services.tsx`, `service-card.tsx`): eyebrow, heading, intro, "View all Services" link and three cards (Trade Gift Cards, Buy & Sell Crypto, Airtime and Data), light and dark from one markup. Section id is `services`, so the hero's "Explore Services" button now lands on it.
- Checked in a headless browser with the real Sora font and the real gift-card and coin art (airtime art was a placeholder). At 1440 every x/y in both frames matches: eyebrow y=112, heading y=145, intro y=261, cards y=366 (x=120, 527, 934), card titles y=268, body y=312, CTA arrows y=459, section height 1024. The hero measurements above are unchanged. No sideways scroll at 360, 390, 768, 1024, 1280, 1440 and 1920 in both themes.

- **How Wallecta works section** (`how-it-works.tsx`, `steps-timeline.tsx`, `featured-service.tsx`, `gift-card-quote-form.tsx`): heading, three-step timeline, and the "Turn your gift cards into value" featured-service card with a working "Sell Gift Card" quote form. Section id is `how-it-works`, so the navbar link lands on it. Built like Services: full-bleed `bg-section`, its own 1440px `@container`, same side margins.
- Checked in a headless browser with the real Sora and Manrope fonts and placeholder icons (the six SVGs were stand-in circles). At 1440 every y/x matches both frames in light and dark: eyebrow y=112, heading y=145, timeline y=206 to 376, card y=430 (1200 x 484), quote panel y=475 (408 x 399), field tops at 152 / 243 / 338 inside the card, CTA y=396, art x=1023 y=570, section height 1024. No sideways scroll at 360, 390, 768, 1024, 1280, 1920 in both themes.

- **Figures and testimonials section** (`testimonials.tsx`, `trust-stats.tsx`, `testimonial-carousel.tsx`, `testimonial-card.tsx`; `lines.tsx` is the `Lines` helper moved out of `steps-timeline.tsx` so both use it): "Trusted by millions" heading, intro, four figures (1M+, 5M+, 100+, 24/7), then "What our users say" with three rating cards and previous / next buttons. Section id is `testimonials`. Built like the other sections: full-bleed `bg-section`, its own 1440px `@container`, dark-only glows (top right and bottom left).
- Checked in a headless browser with the real Sora font and placeholder images (the three photos, the star, the globe and chat icons were stand-ins). At 1440, in both themes: eyebrow y=54, heading y=102, intro y=162, figures y=234, second eyebrow y=379, second heading y=413, cards y=530 (x=122, 527, 933; Figma 932 for the third), name y=52 and quote y=119 inside card 2, arrows y=822 (centred on x=720), section height 1024. No sideways scroll at 360, 390, 768, 1024, 1280, 1920 in both themes. The buttons scroll the track by one card and wrap at the ends (tested at 1024); at 1440 all three cards fit, so they do nothing.

- **Call to action and footer** (`cta-banner.tsx`, `site-footer.tsx`, `footer-theme-switch.tsx`, `footer-icons.tsx`): the "Ready to move your digital value" banner and the footer with logo, four link columns, social icons, copyright and a Light | Dark switch. Both sit after `<Testimonials />` in `page.tsx` (the banner follows the section directly, with the testimonials' own bottom padding as the gap).
- The two Figma groups hold the banner and footer content only (their coordinates were all 0,0 in the generated code, so positions come from the Figma plugin API). Checked in a headless browser with real Sora and Manrope: at 1440 every banner and footer element sits within 1px of the frames in both themes (banner 260px tall, footer starts 260px below the banner top; lockup x=118.5, columns x=527.5 / 676.5 / 830.5 / 971.5, socials x=1195, switch pill x=1200). No sideways scroll at 360, 390, 768, 1024, 1280, 1920. The switch changes the theme and its `aria-pressed` state.

- **Mobile and tablet** (everything above the footer; the footer was left as it already was). Below `lg` the page follows the mobile frame `65:357` (402px wide, dark only): centred hero with the phone drawn at full size and cropped by the page, centred services header with cards 24px apart, three centred steps, the featured card and the quote form as two separate cards with the art under them, centred figures and one testimonial at a time, and a centred banner with the top of the phone. Tablet (`sm` to `lg`) is the same composition with larger type; `md` and up keep the existing timeline and two-column featured card, services go to two columns (the third card centred) and the testimonial track keeps its sideways scroll. Light mode below `lg` has no frame: it reuses the dark layout with the light tokens.
- How it is built: no new components, only responsive classes. Desktop (`lg` and up) is unchanged: a pixel diff of the original and new build at 1440, 1280 and 1024 in both themes differs only in sub-pixel text rendering of one heading and in image resampling (the `sizes` attributes changed). `hero-art.tsx` keeps one set of images and gives each layer two position sets as CSS variables (`--m*` mobile px from the centre, `--d*` desktop cqw), picked with `lg:`.
- Checked in a headless browser with real Sora and the real artwork at 360, 402 and 768 (dark) and 402 (light); no sideways scroll. Hero eyebrow, H1, buttons, feature row and phone sit within 1 to 6px of the frame's y positions (the frame's own status bar offsets everything by 45px).

## Remaining
- Mobile: if the owner wants the frame's exact 7px labels or 4.5px step text back, they are in `hero-features.tsx`, `steps-timeline.tsx` and `trust-stats.tsx` (see "Differences from Figma"). I did not copy them because they are unreadable.
- Mobile: there is no light-mode mobile frame. Ask the designer for one, or accept the derived layout.
- Tablet has no frame at all (`sm` to `lg`). It is the mobile layout scaled up; check it with the designer.
- Add the six testimonial assets: `./fetch-testimonials-assets.sh` (see `client/public/images/ASSETS.md`). Compare with the frames again once the real photos, star and icons are in.
- Testimonials: the three quotes and the "1M+ / 5M+ / 100+ / 24/7" figures are the design's sample content, kept in `testimonials.tsx` and `trust-stats.tsx`. Replace with API data. With only three testimonials the previous / next buttons have nothing to scroll from 1280px up.
- Footer: confirm the background. The frames have none, so the banner and footer use the shared `section` token (`#06064a` dark, `#fafbff` light), like the testimonials frames. Bottom padding under the switch is 64px, measured from the screenshot because the frame ends at the switch.
- Footer links point at planned routes (`/crypto`, `/airtime`, `/about`, `/careers`, `/blog`, `/help`, `/contact`, `/faq`, `/terms`, `/privacy`, `/aml-kyc`); only `/gift-cards` exists. Social links are `#` placeholders (TODO in `site-footer.tsx`).
- Add the six icons: `./fetch-how-it-works-assets.sh` (see `client/public/images/ASSETS.md`). Compare with the frames again once the real icons are in.
- "Get Quote" validates the form (zod, `lib/validations/gift-card-quote.ts`) and then only shows a "coming soon" toast. Wire it to a rates service (`services/gift-cards.ts`) when the API exists. The card-type list is a local copy of the brands in `gift-cards/data.ts`.
- "Start Trading" goes to `/signup`, like the hero's "Get Started".
- Add the assets: `./fetch-services-assets.sh` for the airtime art, and `./fetch-landing-assets.sh` if the hero art is still missing (see `client/public/images/ASSETS.md`). Compare with the frames again once the real files are in.
- A section for the navbar's `#about` link is not designed yet. When it arrives, add it between `<Testimonials />` and `<CtaBanner />` in `page.tsx`.
- Nav links still point at `#products`, `#how-it-works`, `#about`. "Products" may belong on `#services`; ask the designer.
- Card links go to the app routes `/gift-cards`, `/crypto` and `/airtime`. There is no auth guard yet, and `/airtime` may not exist until the other branch lands. Route through `/login` once the guard exists.
- "View all Services" has no destination in the design; it points at `/signup` with a TODO.
- The hero keeps its own `<main id="main">` and Services is a labelled `<section>` after it. When more sections arrive, wrap them all in one `<main>`.
- "Get Started" goes to `/signup`, "Log in" to `/login`.

## Confirm with the designer
- Testimonials: the figures (1M+, 5M+, 100+, 24/7) are brand blue `#2F2FE4` in the dark frame too, on `#06064A`. That is about 2:1 contrast and hard to read. Kept as designed; if it should change, it is one class in `trust-stats.tsx` (`text-brand`).
- Testimonials: Figma centres the eyebrow, heading, intro and figures at x=703, 17px left of the canvas centre (720), while the cards and the buttons are centred at 720. Kept as designed (that block is nudged left from `lg`). Probably unintended.
- Testimonials: the dark frame's buttons sit 16px right and 20px lower (x=680, y=842) than the light frame's (x=664, y=822). Both themes use the light frame's position, centred under the cards.
- Testimonials: card 1 has its name and stars at y=39 and its quote at y=103; cards 2 and 3 have them at y=52 and y=118 / 120. I used cards 2 and 3 for all three (name and stars level with the bottom of the photo, quote 16px below).
- Testimonials: in the dark frame card 2's quote is `#F4D6D6` (pink); the others are white. I used white.
- Testimonials: the 12px dash before "verified user." (`Line 18`) is almost invisible in the dark frame. It is drawn in the text colour in both themes.
- Testimonials copy: card 1 reads "Super fast and easy! gift card and get paid in seconds to minutes." with no verb (probably "Sell a gift card..."). I kept the words and capitalised "Gift". The intro "Join Thousand of user of who trust wallecta with their digital value needs" (light frame: "thier") is rewritten as "Join thousands of users who trust Wallecta with their digital value needs." and the double space in "Best  platform" is removed.
- Testimonials: the eyebrows here are 16px; the Services and How it works eyebrows are 20px. Kept as designed.
- Testimonials: dark cards have a 24px radius and a brand border; light cards have a 48px radius and no border.
- Testimonials: there is no frame for the previous / next buttons beyond the two circles. Hover, focus and the scrolling are mine.
- Footer: link text is regular black in the light frame but semibold lavender (`#E5E5FC`) in the dark frame. Kept per theme (`font-normal dark:font-semibold`); probably one of them is a slip.
- Banner: 1410px wide with 24px radius in the light frame, 1404px with 12px radius in the dark one. Kept per theme (15px / 18px side margins).
- Footer: light social icons are spaced unevenly in Figma (manually placed); both themes use the dark frame's even 16px gap, which ends at the same x.
- How it works: the dark frame's step 3 uses the `user-02` icon (same as step 1); the light frame uses `arrow-data-transfer-horizontal`. Looks like a copy slip in the dark frame, so both themes use the transfer icon.
- How it works: light background is `#F9FAFF` ("main-sections") here, but `#FAFBFF` ("cleanest-bg") in Services, and the section uses the shared `section` token. One level of difference, not visible.
- The dark frame places the gift-card art outside the card (about 7px right, 6px higher than in the light frame). Both themes use the light frame's position, inside the card.
- Dark "Card Type" field has an extra base layer (`#0A0A59` under the brand tint), so it is slightly lighter than the value field. Kept as designed.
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
- Mobile exists for dark only (`65:357`); there is no light mobile frame and no tablet frame. Behavior below 1440px is described below.
- Mobile frame: the "View all Services" link is missing from it. I kept it, centred under the cards.
- Mobile frame: the "Trusted by people, loved for simplicity." heading is left-aligned at x=28 while its eyebrow is centred. I centred both.
- Mobile frame: the hero feature labels are 7px, the step texts 4.5 to 8px and the figure labels 6px (the frame looks scaled down from a larger one). Readable sizes are used instead (see below).
- Mobile frame: eyebrows are `#B9B9F8` (the `eyebrow` token) where desktop dark uses `#8E8EF4` (`section-accent`). Mobile and tablet use `eyebrow`.
- Mobile frame: the banner heading ends in a full stop ("digital value."); the desktop frame does not. Kept without.

## Differences from Figma
- Mobile and tablet (below `lg`): hero feature row is four columns with the label under a 34px circle (11px label; the frame has 7px labels beside the circle). Steps are three centred columns with 12px text (the frame has 4.5 to 8px). The four figures are a row of four with the label under the icon (12px label, 22px figure). Tablet makes these circles and labels larger.
- Mobile and tablet: the navbar is a plain row (logo, toggle, menu) below `sm`, as in the frame, and the pill from `sm`. The theme toggle keeps its 45px size (the frame draws it 33px).
- Mobile and tablet: the hero art glow behind the phone is hidden below `lg` (the mobile frame has none). The dark page glows below `lg` are fixed-pixel 864px circles at the frame's positions (hero, services, how it works, testimonials; `dark:max-lg:block`). So that they are not cut at section edges, the sections, the banner and the footer have a transparent background and no vertical clipping in dark below `lg`; the page colour comes from `LandingShell`. Light mode is unchanged.
- Mobile and tablet: the dark gift-card art offset of the first service card only applies from `lg` (the mobile frame uses the light offset in dark).
- Mobile and tablet: below `md` the featured service card and the quote form are separate cards with a solid brand border in dark (the frame), and the quote fields use the page colour in dark and are 51px tall. From `md` they are inside one card as before.
- Mobile and tablet: heading sizes follow the frame (34px bold section headings, 48px for "Simple from Start to finish.", 42px ExtraBold hero H1). Sora 800 was added to the font weights in `app/layout.tsx` for the hero H1.
- Testimonials: the arrows are lucide `ArrowLeft` / `ArrowRight` (1.5 stroke), not the rotated `ic:twotone-arrow-downward` exports. They are brand blue in light and white in dark. The dash before "verified user." is a CSS rule, not the exported SVG. The user and transfer icons reuse the How it works files.
- Testimonials: the quote line breaks only apply from 1440px (the `Lines` helper); below that the text wraps naturally. The rating is a `role="img"` group labelled "Rated 5 out of 5". "Trusted by millions" and "What our users say" are typed in normal case and uppercased with CSS.
- Testimonials layout: the four figures are in one row from `lg`, two columns from `sm`, one column below. The cards are a three-column grid from `xl`; below it they keep their 385px width (at most the viewport minus 48px) in a sideways scroll-snap track, which the buttons move.
- Testimonials: the two glows are CSS circles (`Ellipse 30` top right, `Ellipse 29` bottom left; 864px, brand, blur 400px), dark only.
- Footer and banner copy fixes: "Comapny" to "Company", "Terms of Services" to "Terms of Service", "Your digital Value simplified" to "Your digital value simplified", "Join wallecta today" to "Join Wallecta today", "was to trade" to "way to trade".
- Footer: the logo lockup and the four social icons are inline SVG from the Figma exports (`footer-icons.tsx`), coloured with `currentColor` (brand blue or white for the logo; black or brand blue for the icons). The wordmark is outlined text, so no Nohemi font is needed. The sun and copyright icons are lucide (`SunMedium`, `Copyright`).
- Banner: the phone is `/images/auth/phone.png` (same "Wallecta phone 1" layer as the login page), so there is nothing new to download. Below lg the phone is cropped and centred under the copy.
- Footer: from lg every block is absolutely positioned at its Figma coordinates (x as cqw of the 1440 canvas, y in px); below lg it stacks and the link columns wrap into a 2 or 4 column grid.
- How it works copy fixes: "Complete the" to "complete the", "Trade i through wallecta" to "Trade it through Wallecta", "unneccesary" to "unnecessary", the double space in "Complete your  transaction" removed. The eyebrows are typed in normal case and uppercased with CSS.
- How it works: the chevron in the card-type field and the arrow in "Start Trading" are lucide (`ChevronDown`, `ArrowRight`), not the Figma exports; they follow the theme colour. The user, check, transfer, check-circle and gift-card icons are the Figma exports.
- How it works: lines (dividers, baseline, dots) are CSS. The card and quote-panel borders are CSS gradient borders (`service-card-frame`, `service-panel-frame` in `globals.css`) using the stops and angles of Figma's gradient strokes (111deg and 134deg).
- How it works: line breaks inside the step texts only apply from 1440px; the timeline is three columns from `md` (icon above text) and icon-beside-text from `xl`; the featured card is three columns from `xl`, two from `md` (art centred below), one below. Paragraphs use a 20px line height, as in Services.
- How it works: the card-type field is a native `<select>` (styled), so keyboard and screen readers work. The value field shows a `$` prefix and accepts digits and one decimal point.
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
