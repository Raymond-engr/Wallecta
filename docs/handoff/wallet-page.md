# Handoff: Wallet page (`/wallet`)

Source: Figma file `QOO2CoD2JYMiHX3jEChfoX`, node `18:419`. Read `CONTINUE.md` first.

## Done
Page, shared `(app)` shell, balance hide toggle, transaction type filter, responsive layout.

## Remaining
- Export the assets listed in `client/public/images/ASSETS.md`.
- Merge with the dashboard work: keep ONE shell (`components/app/app-shell.tsx`, `(app)/layout.tsx`).
- Not wired: Deposit, Withdraw, action tiles, bank buttons, KYC, View/options, date ranges, search, notifications.
- All data (including user name) is hardcoded sample data. Chart curve is a placeholder.
- Many nav links point to routes that do not exist yet.
- Compare against the frame in a browser; not yet visually checked.

## Differences from Figma
- lucide icons instead of the Figma icons.
- Fixed: "Dashboard", "Wallet History", "higher limits", "12.5%", "DEP-74583921".
- Table badges raised from about 4.6px to 8px for legibility.
- "Available Balance" appears three times in the design; confirm the real labels.
