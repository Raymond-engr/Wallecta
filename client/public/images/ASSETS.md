# Assets to export from Figma

Figma file: **Wallecta** (`XU5gND1ZNmAXnyBAGucPpp`).

## Login and signup pages (frames `46:1126` login, `46:4084` signup, file `QOO2CoD2JYMiHX3jEChfoX`)

Run `./fetch-auth-assets.sh` from the repo root, and `./fetch-landing-assets.sh` for the phone and the two coins, which
the login panel, the signup panel and the landing hero all share (identical images in the frames). Links expire
7 days after 2026-12-09. Or export by hand:

| Layer (node id) | Format | Scale | Save as |
|---|---|---|---|
| `Group 7`, the Wallecta logo (`46:2067`) | SVG | 1x | `brand/wallecta-logo.svg` |
| `Search`, Google "G" (`46:2076`) | PNG | original image (128 x 128) | `icons/google.png` |
| `Apple black logo` (`46:2080`) | PNG | original image | `icons/apple.png` |
| Facebook icon (`46:5040`) | PNG | original image | `icons/facebook.png` |
| X / Twitter icon (`46:5042`) | PNG | original image | `icons/x.png` |
| `image 21`, card + cube + shield on the signup panel (`46:4868`) | PNG | original image (1134 x 944) | `auth/signup-cards.png` |
| Blue panel pattern (steps below) | PNG | 2x | `auth/pattern-bg.png` |
| `Wallecta phone 1` (`46:1910`), `Gemini_Generated_Image...` (`46:1908`), `image 20` (`46:1909`) | PNG | original image | `auth/phone.png`, `auth/coin-left.png`, `auth/coin-right.png` |

Keep PNG (not JPG) for the artwork: it needs transparency. The signup panel is three layers (the two shared coins at
752 and 773 px, plus `signup-cards.png`), placed like the login panel's; there is no composite image.
`image 21` has a drop shadow as a layer effect, which `signup-art.tsx` reproduces in CSS.

### Panel pattern (`auth/pattern-bg.png`)

The pattern is five rotated frames of vector glyphs, so it is one image instead of rebuilt in code. The same pattern is on both panels.

1. In Figma, duplicate the login panel (`46:1127`).
2. In the **duplicate**, delete the three image layers (`46:1908`, `46:1909`, `46:1910`).
3. Export the duplicate as PNG at 2x (1372 x 1952), save as `pattern-bg.png`, then delete the duplicate.

The blue fill is part of this image; the panel also has the same blue behind it.

## Wallet page (frame `18:419`, file `QOO2CoD2JYMiHX3jEChfoX`)

| Layer (node id) | Format | Scale | Save as |
|---|---|---|---|
| Sidebar logo, mark + wordmark (`18:560`) | SVG | 1x | `client/public/images/brand/wallecta-sidebar-logo.svg` |
| Header avatar circle (`18:430`) | PNG | 3x | `client/public/images/app/avatar.png` |
| `image 25`, shield (`18:665`) | PNG | 3x | `client/public/images/wallet/shield.png` |

## Gift Cards page (frame `19:32`)

All under `client/public/images/gift-cards/`, PNG.

| Layer (node id) | Save as |
|---|---|
| `image 21` hero (`19:372`) | `hero.png` |
| `image 28` shield (`19:251`) | `security.png` |
| Amazon (`19:491`), Apple (`19:497`), Google Play (`19:502`), Steam (`19:507`), eBay (`19:512`), Walmart (`19:517`) | `brands/{amazon,apple,google-play,steam,ebay,walmart}.png` |
| Flags US (`19:430`), UK (`19:435`), EU (`19:533`), CA (`19:436`), AU (`19:437`) | `flags/{us,uk,eu,ca,au}.png` |

## Dashboard page (frame `18:17`, file `QOO2CoD2JYMiHX3jEChfoX`)

Sidebar logo and avatar already exist from the wallet page. New files, all under `client/public/images/dashboard/`:

| Layer (node id) | Format | Scale | Save as |
|---|---|---|---|
| `Wallecta phone 1` (`18:342`) | PNG | 2x | `hero-phone.png` |
| `image 24`, shield (`18:303`) | PNG | 3x | `kyc-shield.png` |
| `Spotify` (`18:287`) | PNG | 3x | `brands/spotify.png` |
| `Bitcoin` (`18:288`) | PNG | 3x | `brands/bitcoin.png` |
| `ant-design:amazon-circle-filled` (`18:293`) | SVG | 1x | `brands/amazon.svg` |
| `Frame 427318377`, wallet chart (`18:306`) | SVG | 1x | `overview-chart.svg` |

## Crypto page (frame `36:38`, file `QOO2CoD2JYMiHX3jEChfoX`)

All under `client/public/images/crypto/`.

| Layer (node id) | Format | Scale | Save as |
|---|---|---|---|
| Bitcoin (`36:449`) | PNG | 3x | `coins/bitcoin.png` |
| Ethereum (`36:399`) | PNG | 3x | `coins/ethereum.png` |
| Tether (`36:450`) | PNG | 3x | `coins/tether.png` |
| Solana, `540291286568722251-removebg-preview 1` (`36:423`) | PNG | 3x | `coins/solana.png` |
| BNB, `Frame` (`36:551`) | PNG | 3x | `coins/bnb.png` |
| Donut ring (`36:539`) | SVG | 1x | `portfolio-ring.svg` |
| Portfolio wave (`36:213`) | SVG | 1x | `portfolio-wave.svg` |

The shield reuses `gift-cards/security.png`.

## Landing page (frames `18:892` light and `18:956` dark, file `QOO2CoD2JYMiHX3jEChfoX`)

Run `./fetch-landing-assets.sh` from the repo root (links expire 7 days after 2026-12-09), or export by hand:

| Layer (node id) | Format | Scale | Save as |
|---|---|---|---|
| Logo, `Group 7` (`18:908`, light frame) | SVG | 1x | `brand/wallecta-logo-nav.svg` |
| Logo, `Group 7` (`18:971`, dark frame, white) | SVG | 1x | `brand/wallecta-logo-nav-dark.svg` |
| `flash` (`18:935`) | SVG | 1x | `landing/icons/flash.svg` |
| `trophy` (`18:938`) | SVG | 1x | `landing/icons/trophy.svg` |
| `security-validation` (`18:945`) | SVG | 1x | `landing/icons/security-validation.svg` |
| `headset` (`18:950`) | SVG | 1x | `landing/icons/headset.svg` |
| `image 19`, bitcoin coin (`18:922`) | PNG | 2x | `landing/coin-bitcoin.png` |

### "Our services" section (frames `50:5104` dark and `50:5134` light, same file)

Run `./fetch-services-assets.sh` from the repo root (links expire 7 days after 2026-12-09), or export by hand.
Only one new file is needed; the other two cards reuse existing images.

| Layer (node id) | Format | Scale | Save as |
|---|---|---|---|
| `image 22`, airtime and data art (`50:5120` dark frame, `50:5150` light frame) | PNG | 3x | `landing/service-airtime.png` (drawn at 176 x 176) |

Reused, nothing to export:

| Card | Layer (node id, dark frame) | File |
|---|---|---|
| Trade Gift Cards | `image 21` (`50:5114`), same artwork as the Gift Cards hero | `gift-cards/hero.png` |
| Buy & Sell Crypto | `image 19` (`50:5127`), same as the hero's bitcoin coin | `landing/coin-bitcoin.png` |

Shared with the login panel (same files, so they are not duplicated):

| Layer (node id) | Format | Scale | Save as |
|---|---|---|---|
| `Wallecta phone 1` (`18:921`) | PNG | original image (4000 x 3000) | `auth/phone.png` |
| `Gemini_Generated_Image...` (`18:919`) | PNG | original image | `auth/coin-left.png` |
| `image 20` (`18:918`) | PNG | original image | `auth/coin-right.png` |

The phone sticks out of the frame, so use the layer's original image, not a clipped export of the node.
The glows behind the hero are CSS circles, so there are no files for them. The right coin is the same image in
light and dark; the dark tint comes from the glow above it.

### "How Wallecta works" section (frames `53:5167` dark and `53:5247` light, same file)

Run `./fetch-how-it-works-assets.sh` from the repo root (links expire 7 days after 2026-12-09), or export by hand.
All under `client/public/images/landing/how-it-works/`, SVG, 1x. The gift-card artwork is not new (see below).

| Layer (node id) | Save as | Drawn at |
|---|---|---|
| `user-02` (`53:5172`, step 1 icon) | `user.svg` | 24 x 24 |
| `square-check` (`53:5181`, step 2 icon) | `square-check.svg` | 24 x 24 |
| `arrow-data-transfer-horizontal` (`53:5270`, step 3 icon, **light frame**; the dark frame reuses `user-02` there) | `transfer.svg` | 24 x 24 |
| `mdi:check-circle` (`53:5288`, benefit list; same in both frames) | `check-circle.svg` | 24 x 24 |
| `gift-card-02` (`53:5307`, card-type field, light frame) | `gift-card.svg` | 24 x 24 |
| `gift-card-02` (`53:5227`, card-type field, dark frame) | `gift-card-dark.svg` | 24 x 24 |

Reused, nothing to export: `image 21` / `image 22` (`53:5318` light, `53:5238` dark) is the same artwork as the Gift Cards hero, so the card uses `gift-cards/hero.png`.

### "Trusted by millions" figures and testimonials (frames `54:5326` dark and `54:5413` light, same file)

Run `./fetch-testimonials-assets.sh` from the repo root (links expire 7 days after 2026-12-09), or export by hand.
All under `client/public/images/landing/testimonials/`. The avatars and the star are the same in both frames.

| Layer (node id, dark frame) | Format | Scale | Save as | Drawn at |
|---|---|---|---|---|
| `Ellipse 28`, Albert N.'s photo (`54:5368`) | PNG | original image | `albert.png` | 64 x 64, round |
| `Ellipse 28`, Cosmos A.'s photo (`54:5380`) | PNG | original image | `cosmos.png` | 64 x 64, round |
| `Ellipse 28`, Rita O.'s photo (`54:5392`) | PNG | original image | `rita.png` | 64 x 64, round |
| `Star` (`54:5372`, same image in every star) | PNG | original image | `star.png` | 24 x 24 |
| `globe-02` (`54:5351`) | SVG | 1x | `icons/globe.svg` | 24 x 24 |
| `chat` (`54:5361`) | SVG | 1x | `icons/chat.svg` | 24 x 24 |

Reused, nothing to export: `user-02` (`54:5335`) is `landing/how-it-works/user.svg` and `arrow-data-transfer-horizontal`
(`54:5343`) is `landing/how-it-works/transfer.svg`. The glows are CSS circles; the "Line 18" dash and the arrows are CSS and lucide.

### Referrals page (frame `76:1636`, file `QOO2CoD2JYMiHX3jEChfoX`)

Run `./fetch-referral-assets.sh` from the repo root (links expire 7 days after 2026-12-10), or export by hand.
Both files go in `client/public/images/referrals/`, SVG, 1x, drawn at 48 x 48 inside the round badge on the stat cards.
Every other icon on this page is lucide, and the circles, step dots and connector line are CSS.

| Layer (node id) | Format | Scale | Save as |
|---|---|---|---|
| `user-group-03`, Total Referrals icon (`76:1836`) | SVG | 1x | `referrals/user-group.svg` |
| `money-bag-02`, Total Earned icon (`76:1824`) | SVG | 1x | `referrals/money-bag.svg` |

## Transactions page (frame `76:2458`, file `QOO2CoD2JYMiHX3jEChfoX`)

Run `./fetch-transactions-assets.sh` from the repo root (links expire 7 days after 2026-12-10), or export by hand.
Both under `client/public/images/transactions/`, SVG.

| Layer (node id) | Format | Scale | Save as |
|---|---|---|---|
| `Vector 37`, Total Volume wave (`76:2641`) | SVG | 1x | `insights-wave.svg` |
| `Ellipse 73`, grey dot before each Type (`76:2905`) | SVG | 1x | `type-dot.svg` |

The shield in "Stay safe, Stay Secure" (`image 28`, `76:2693`) is the same image as the gift-cards one (`19:251`), so the
page uses `images/gift-cards/security.png`.

### Airtime & Data page (frame `77:3015`, file `QOO2CoD2JYMiHX3jEChfoX`)

Run `./fetch-airtime-assets.sh` from the repo root (links expire 7 days after 2026-12-10), or export by hand.
All files go in `client/public/images/airtime/`, PNG, original image (not a render of the layer).
Every icon on this page is lucide, and the circles, bars and tab tint are CSS.

| Layer (node id) | Format | Scale | Save as | Drawn at |
|---|---|---|---|---|
| `image 42`, MTN logo (`77:3310`) | PNG | original image | `networks/mtn.png` | 44 x 44 round (22 x 22 in data plans, 24 x 18 in the network field) |
| `image 41`, Airtel logo (`77:3299`) | PNG | original image | `networks/airtel.png` | same sizes |
| `image 43`, Glo logo (`77:3321`) | PNG | original image | `networks/glo.png` | same sizes |
| `image 44`, 9mobile logo (`77:3433`) | PNG | original image | `networks/9mobile.png` | same sizes |
| `Nigeria` flag (`77:3405`) | PNG | original image | `flags/ng.png` | 18 x 18 round |

Reused, nothing to export: the shield on the "Secured & Verified" card (`image 28`, `77:3275`, 92 x 69) has the same
proportions as `gift-cards/security.png`, so the card uses that file. Check it looks the same.
