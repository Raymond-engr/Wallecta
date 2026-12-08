# Handoff: Dashboard page (`/dashboard`)

Source: Figma file `QOO2CoD2JYMiHX3jEChfoX`, node `18:17`. Read `CONTINUE.md` first. Builds on the wallet commit (shell, tokens, `card` class).

## Done
- Page, responsive layout, 6 new components in `client/src/components/dashboard/`.
- Reuses the shared `(app)` shell, the `card` class and the wallet `BalanceCard` (the blue card is identical in both frames). No second shell.
- Layout: two columns (636 / 448, 22px gap) from `xl`. Below that, one column in this order: welcome, balance, quick actions, popular services, transactions, wallet overview, KYC.
- Checked in a headless browser at 1440, 1280, 1024, 768 and 390 px: no horizontal overflow. Done with placeholder images and fallback fonts, so a pixel comparison with real assets is still open.

## Remaining
- Add the assets listed under "Dashboard page" in `client/public/images/ASSETS.md`.
- Not wired: transaction row menu, "View all" links (`/services` does not exist), Verify Now, range select, search, notifications.
- All data is hardcoded sample data (user name, transactions, stats). Wallet overview chart is a static picture.
- Greeting always says "Good morning"; make it follow local time.
- `BalanceCard` lives in `components/wallet/`. Move it to a shared place (e.g. `components/app/`) when convenient. Same for the `card` class exported from `wallet/sections.tsx`.
- Many nav and tile links point to routes that do not exist yet (`/crypto`, `/airtime`, `/transactions`).

## Differences from Figma
- lucide icons instead of the Figma icons (same choice as the shell and wallet page).
- Fixed: "Aritime" to "Airtime", "%12.5" to "12.5%".
- Kept as designed: heading "Recent Transaction" (singular), first amount red and the rest dark, 75px empty space above the Popular Services titles (an icon slot nobody filled).
- Normalised: transaction rows use an even 84px rhythm (the design places icons 17 to 27px from the divider); quick action text is centred; the three slightly different card border colours (black or navy at 3%) are one.
- Range select: the "Last 30 Days" option is invented. The design sets both opacity 50% and a 50% colour on the label, so it is very faint.
- Hero heading drops from 36px to 28px when the card is narrower than 636px, so it never meets the phone image.

## Confirm with the designer
- "Wallet Deposit" shows `-₦50,000.00` (money out). Every row is negative; copied as designed.
- "Available Balance" appears three times on the blue card (same as the wallet page).
