# Assets to export from Figma

Figma file: **Wallecta** (`XU5gND1ZNmAXnyBAGucPpp`).

## Login Page (`286:8836`)

> **Shortcut:** `./fetch-landing-assets.sh` (repo root) downloads rows 1, 4, 5 and 6 from the landing frames,
> which use the same artwork (same layer names and sizes), and derives row 1 from the dark logo.
> Rows 2, 3, 7 and the signup rows 8 to 10 still need a manual export; they live in the Wallecta file.

In Figma: select the layer (Cmd/Ctrl+F, paste the node id, or click it in the Layers panel)
→ right sidebar **Export** → `+` → pick the format/scale below → **Export**.
Then rename the file and drop it at the path shown. Names and paths must match exactly;
the code already points at them.

| # | Layer (node id)                            | Format | Scale | Save as                                     | Displays at |
|---|--------------------------------------------|--------|-------|---------------------------------------------|-------------|
| 1 | `Group 7` (`286:9777`), the Wallecta logo  | SVG    | 1x    | `client/public/images/brand/wallecta-logo.svg` | 121 x 42    |
| 2 | `Search` (`286:9784`), Google "G" icon     | PNG    | 3x    | `client/public/images/icons/google.png`        | 24 x 24     |
| 3 | `Apple black logo` (`286:9787`)            | PNG    | 3x    | `client/public/images/icons/apple.png`         | 24 x 24     |
| 4 | `Wallecta phone 1` (`286:9620`), phone mockup | PNG | 1x    | `client/public/images/auth/phone.png`          | 1691 x 1268 (clipped by panel) |
| 5 | `Gemini_Generated_Image_...` (`286:9618`), left coin | PNG | 2x | `client/public/images/auth/coin-left.png`  | 298 x 298   |
| 6 | `image 20` (`286:9619`), right coin        | PNG    | 2x    | `client/public/images/auth/coin-right.png`     | 356 x 356   |
| 7 | Background pattern (see below)             | PNG    | 2x    | `client/public/images/auth/pattern-bg.png`     | fills panel |

Keep PNG (not JPG) for 4 to 6: they need transparency.

## #7 Background pattern (the blue panel with the repeating W marks)

The pattern is ~150 vector layers rotated 45 degrees, so it is exported as one image instead of rebuilt in code:

1. In Figma, duplicate `Frame 427318306` (`286:8837`), the whole right-hand blue panel.
2. In the **duplicate**, delete the three image layers: `286:9618`, `286:9619`, `286:9620`.
3. Select the duplicate, Export PNG at 2x (should be about 1372 x 1952), save as `pattern-bg.png`.
4. Delete the duplicate from the Figma file.

Until these files exist the page still builds and runs; the images simply 404 (broken/blank spots).

## Signup page (`297:10060`)

Reuses login's `wallecta-logo.svg`, `google.png`, `apple.png` and `pattern-bg.png`. New files:

| # | What                                   | Format | Scale | Save as                                  | Displays at |
|---|----------------------------------------|--------|-------|------------------------------------------|-------------|
| 8 | Facebook icon in the signup social row | PNG    | 3x    | `client/public/images/icons/facebook.png` | about 28 x 28 |
| 9 | X (Twitter) icon in the signup social row | PNG | 3x    | `client/public/images/icons/x.png`        | about 24 x 24 |
| 10 | Signup panel artwork (see below)      | PNG    | 2x    | `client/public/images/auth/signup-art.png` | fills panel |

Node ids for these were not read (the Figma MCP quota ran out), so find the layers by name inside frame `297:10060`
(open the social-button frames for #8 and #9).

### #10 Signup panel artwork

One transparent PNG with the coin, cube, card, shield and second coin in place:

1. In Figma, duplicate the blue panel of the signup frame (the rounded rectangle on the right).
2. In the **duplicate**, delete the repeating-W pattern layers (the rotated frames) and turn the blue fill **off** so the background is transparent.
   Keep the big coin, the blue cube, the metal card, the shield and the bottom-right coin.
3. Select the duplicate (must stay 686 x 976), Export PNG at 2x (about 1372 x 1952), save as `signup-art.png`.
4. Delete the duplicate from the Figma file.

The blue fill and pattern come from the shared `pattern-bg.png` underneath, so they must not be baked into this file.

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
