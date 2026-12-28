# Wallecta Media & Visual Assets Map

A quick-reference catalog of all available image, SVG, and visual assets under `public/images/`, plus reusable visual components in `src/components/`.

> **How to use this map:** When building new components or screens, check here to see if an existing asset is a **best fit** for your use case. **Reusing an asset is optional, not mandatory** — only pick one when its style, proportions, and meaning genuinely fit the UI. For standard UI icons, prefer `lucide-react`; for bespoke illustrations not covered below, export new Figma assets into `public/images/<feature>/` (see `public/images/ASSETS.md`).

---

## 1. Brand & Logos

| Public Path | Format | Notes / Best Fit |
|---|---|---|
| `/images/brand/wallecta-logo.svg` | SVG | Full Wallecta mark + wordmark for light surfaces (auth headers, light backgrounds). |
| `/images/brand/wallecta-sidebar-logo.svg` | SVG | Compact mark + wordmark sized for the signed-in app sidebar. |
| `/images/brand/wallecta-logo-nav.svg` | SVG | Top navigation bar logo (light mode). |
| `/images/brand/wallecta-logo-nav-dark.svg` | SVG | Top navigation bar logo (white wordmark for dark mode). |

---

## 2. 3D Hero, Phone & Decorative Artwork

| Public Path | Format & Size | Notes / Best Fit |
|---|---|---|
| `/images/auth/phone.png` | PNG (4000×3000, transparent) | 3D Wallecta phone mockup; best for hero showcases and feature banners. |
| `/images/dashboard/hero-phone.png` | PNG (4000×3000, transparent) | 3D Wallecta phone mockup (dashboard variant). |
| `/images/auth/coin-left.png` | PNG (1024×1024, transparent) | Floating 3D coin accent (left-angled). |
| `/images/auth/coin-right.png` | PNG (1024×1024, transparent) | Floating 3D coin accent (right-angled). |
| `/images/landing/coin-bitcoin.png` | PNG (1024×1024, transparent) | 3D Bitcoin coin illustration; best for crypto promos and service cards. |
| `/images/auth/signup-cards.png` | PNG (1134×944, transparent) | 3D card + cube + shield artwork; great for empty right-pane whitespace or security/card promos (also wrapped by `<RightPaneArt />`). |
| `/images/cards/empty-cards-stack.png` | PNG (1024×1024) | Isometric 3-card stack illustration for the `/cards` empty state. |
| `/images/transactions/empty-transactions.png` | PNG (1024×1024) | 3D isometric ledger sheet illustration for empty transaction history states. |
| `/images/airtime/empty-topups.png` | PNG (1024×1024) | 3D isometric smartphone & signal arcs illustration for `/airtime` empty top-ups state. |
| `/images/gift-cards/empty-orders.png` | PNG (1024×1024) | 3D fanned gift card e-voucher illustration for `/gift-cards` empty state. |
| `/images/crypto/empty-orders.png` | PNG (1024×1024) | 3D floating crypto tokens & swap arc illustration for `/crypto` empty state. |
| `/images/gift-cards/hero.png` | PNG (1134×944, transparent) | Gift cards 3D hero artwork; fits gift card promos, banners, and service cards. |
| `/images/landing/service-airtime.png` | PNG (1024×1024, transparent) | Airtime & data 3D service illustration. |
| `/images/auth/pattern-bg.png` | PNG (1372×1952) | Blue geometric glyph pattern background; best for full-bleed blue showcase panels. |

---

## 3. Security & Trust Shields

| Public Path | Format & Size | Notes / Best Fit |
|---|---|---|
| `/images/gift-cards/security.png` | PNG (400×300, transparent) | Compact 3D security shield; best for "Secured & Verified" / "Stay Safe" info cards. |
| `/images/dashboard/kyc-shield.png` | PNG (687×725, transparent) | Larger 3D KYC verification shield; best for identity/verification banners. |
| `/images/wallet/shield.png` | PNG (736×1104, transparent) | Tall 3D wallet security shield; best for vertical security callouts or modals. |

---

## 4. Crypto Coin Icons

| Public Path | Format & Size | Coin |
|---|---|---|
| `/images/crypto/coins/bitcoin.png` | PNG (128×128, transparent) | Bitcoin (BTC) |
| `/images/crypto/coins/ethereum.png` | PNG (128×128, transparent) | Ethereum (ETH) |
| `/images/crypto/coins/tether.png` | PNG (128×128, transparent) | Tether (USDT) |
| `/images/crypto/coins/solana.png` | PNG (500×500, transparent) | Solana (SOL) |
| `/images/crypto/coins/bnb.png` | PNG (738×738, transparent) | BNB |

---

## 5. Brand & Merchant Logos

### Gift Card Brands (`public/images/gift-cards/brands/`)

| Public Path | Format & Size | Brand |
|---|---|---|
| `/images/gift-cards/brands/amazon.png` | PNG (736×736, transparent) | Amazon |
| `/images/gift-cards/brands/apple.png` | PNG (720×720, transparent) | Apple |
| `/images/gift-cards/brands/ebay.png` | PNG (564×301, transparent) | eBay |
| `/images/gift-cards/brands/google-play.png` | PNG (128×128, transparent) | Google Play |
| `/images/gift-cards/brands/steam.png` | PNG (736×736, transparent) | Steam |
| `/images/gift-cards/brands/walmart.png` | PNG (736×736, transparent) | Walmart |

### Dashboard / Popular Service Brands (`public/images/dashboard/brands/`)

| Public Path | Format & Size | Brand |
|---|---|---|
| `/images/dashboard/brands/amazon.svg` | SVG | Amazon (circle filled icon) |
| `/images/dashboard/brands/bitcoin.png` | PNG (128×128, transparent) | Bitcoin |
| `/images/dashboard/brands/spotify.png` | PNG (128×128) | Spotify |

---

## 6. Telecom Network Logos (`public/images/airtime/networks/`)

| Public Path | Format & Size | Network |
|---|---|---|
| `/images/airtime/networks/mtn.png` | PNG (300×300) | MTN |
| `/images/airtime/networks/airtel.png` | PNG (574×642) | Airtel |
| `/images/airtime/networks/glo.png` | PNG (300×300) | Glo |
| `/images/airtime/networks/9mobile.png` | PNG (384×384) | 9mobile |

---

## 7. Country & Currency Flags

| Public Path | Format & Size | Country / Region |
|---|---|---|
| `/images/gift-cards/flags/us.png` | PNG (128×128, transparent) | United States (USD) |
| `/images/gift-cards/flags/uk.png` | PNG (128×128, transparent) | United Kingdom (GBP) |
| `/images/gift-cards/flags/eu.png` | PNG (128×128, transparent) | European Union (EUR) |
| `/images/gift-cards/flags/ca.png` | PNG (128×128, transparent) | Canada (CAD) |
| `/images/gift-cards/flags/au.png` | PNG (128×128, transparent) | Australia (AUD) |
| `/images/airtime/flags/ng.png` | PNG (128×128, transparent) | Nigeria (NGN) |

---

## 8. Social & OAuth Icons (`public/images/icons/`)

| Public Path | Format & Size | Provider |
|---|---|---|
| `/images/icons/google.png` | PNG (128×128, transparent) | Google |
| `/images/icons/apple.png` | PNG (128×128) | Apple |
| `/images/icons/facebook.png` | PNG (128×128, transparent) | Facebook |
| `/images/icons/x.png` | PNG (128×128, transparent) | X (Twitter) |

---

## 9. Avatars & Testimonials

| Public Path | Format & Size | Notes / Best Fit |
|---|---|---|
| `/images/app/avatar.png` | PNG (80×80, transparent) | Default user avatar placeholder (header / profile fallback). |
| `/images/landing/testimonials/albert.png` | PNG (128×128, transparent) | Sample customer avatar (Albert N.). |
| `/images/landing/testimonials/cosmos.png` | PNG (128×128, transparent) | Sample customer avatar (Cosmos A.). |
| `/images/landing/testimonials/rita.png` | PNG (128×128, transparent) | Sample customer avatar (Rita O.). |
| `/images/landing/testimonials/star.png` | PNG (128×128, transparent) | Filled rating star graphic. |

---

## 10. Charts, Waves & Decorative Vectors

| Public Path | Format | Notes / Best Fit |
|---|---|---|
| `/images/crypto/portfolio-ring.svg` | SVG | Donut ring graphic for portfolio/allocation summaries. |
| `/images/crypto/portfolio-wave.svg` | SVG | Decorative wave sparkline for portfolio cards. |
| `/images/dashboard/overview-chart.svg` | SVG | Wallet overview chart sparkline. |
| `/images/transactions/insights-wave.svg` | SVG | Total volume wave graphic for stats cards. |
| `/images/transactions/type-dot.svg` | SVG | Subtle grey dot indicator used before transaction types. |

---

## 11. Feature, Step & Badge Icons (SVG)

| Public Path | Format | Notes / Best Fit |
|---|---|---|
| `/images/landing/icons/flash.svg` | SVG | Speed / instant settlement icon. |
| `/images/landing/icons/trophy.svg` | SVG | Best rates / rewards icon. |
| `/images/landing/icons/security-validation.svg` | SVG | Security / verification icon. |
| `/images/landing/icons/headset.svg` | SVG | Customer support / 24-7 help icon. |
| `/images/landing/how-it-works/user.svg` | SVG | Account / user step icon. |
| `/images/landing/how-it-works/square-check.svg` | SVG | Selection / verification step icon. |
| `/images/landing/how-it-works/transfer.svg` | SVG | Swap / transfer step icon. |
| `/images/landing/how-it-works/check-circle.svg` | SVG | Benefit checklist icon. |
| `/images/landing/how-it-works/gift-card.svg` | SVG | Gift card icon (light theme). |
| `/images/landing/how-it-works/gift-card-dark.svg` | SVG | Gift card icon (dark theme). |
| `/images/landing/testimonials/icons/globe.svg` | SVG | Global reach / community stat icon. |
| `/images/landing/testimonials/icons/chat.svg` | SVG | Reviews / feedback stat icon. |
| `/images/referrals/user-group.svg` | SVG | Total referrals badge icon. |
| `/images/referrals/money-bag.svg` | SVG | Total earned / cash reward badge icon. |

---

## 12. Reusable Visual Components (`src/components/`)

Before manually wiring `<Image>` or inline SVGs for common entities, check these existing wrappers:

- **`RightPaneArt`** (`@/components/app/right-pane-art`) — Renders `/images/auth/signup-cards.png` cleanly in desktop (`xl+`) right-column whitespace.
- **`BrandLogo`** (`@/components/gift-cards/brand-logo`) — Renders themed gift card brand tiles/cards using `/images/gift-cards/brands/*` with styled fallbacks.
- **`NetworkLogo`** (`@/components/airtime/network-logo`) — Renders circular telecom network badges using `/images/airtime/networks/*`.
- **`VerifiedMark`** (`@/components/profile/verified-mark`) — Verified account badge indicator.
- **`StatusBadge`** (`@/components/app/status-badge`) — Completed / Processing / Failed status pills.
- **Standard UI icons:** Use `lucide-react` for general UI icons (arrows, chevrons, close, copy, search, etc.) rather than adding new SVG files.
