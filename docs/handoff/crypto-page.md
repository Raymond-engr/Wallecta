# Handoff: Crypto page (`/crypto`)

Source: Figma file `QOO2CoD2JYMiHX3jEChfoX`, node `36:38`. Read `client/CONVENTIONS.md` first.
Depends on the shared-components refactor commit. Components are in `client/src/components/crypto/`.

## Done
All sections in the frame, Markets tabs, responsive from 360px.

## Remaining
- Add the assets listed in `client/public/images/ASSETS.md`. Layout was checked with placeholder
  coins, ring and wave, so compare with the frame again once the real files are in.
- Not wired: Buy/Sell/Trade buttons, View all assets, quick actions, Start Trading, row View/options.
- All data is hardcoded sample data. The donut ring and wave are static images, not charts.

## Confirm with the designer
- Portfolio mixes currencies: `$2,450.32`, `₦2,450.32`, `₦1230.45`, `+$270.32` (which has no label).
- Portfolio Overview repeats the same percentage in two columns.
- "Security & KYC" (already verified) has a "Start Trading" button, as does the card under it.
- Blank circle next to "Your Crypto Portfolio": an eye toggle, an info icon, or nothing?
- Ripple has no icon.

## Differences from Figma
- lucide icons instead of the Figma icons.
- Fixed: "Crypto" eyebrow (frame says "Gift Cards"), "Ethereum", "Transactions", "real-time",
  "DEP-74583921", missing `%` signs.
- Omitted: two clipped transaction rows, clipped text inside the KYC card, a stray "more" icon
  over the market tabs.
- Added (not in the design): selected style for market tabs, "No losers" empty state.
- Table status badges are 8px (about 5px in the frame).
- Legend dot colors are estimated from a screenshot.
