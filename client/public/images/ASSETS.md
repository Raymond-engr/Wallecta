# Assets to export from Figma (Login Page)

Figma file: **Wallecta** (`XU5gND1ZNmAXnyBAGucPpp`), frame **Login Page** (`286:8836`).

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
