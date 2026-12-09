#!/usr/bin/env bash
# Run from the Wallecta repo root. Figma links expire 7 days after 2026-12-09.
set -euo pipefail
d=client/public/images/crypto
mkdir -p "$d/coins"
base=https://www.figma.com/api/mcp/asset/baa9e6ef-f52b-4189-b61d-eba7273306d5
get() { curl -fsSL "$base/$2" -o "$d/$1" && echo "ok $1"; }
get coins/bitcoin.png cee77.png
get coins/ethereum.png 01e7a.png
get coins/tether.png 75d4f.png
get coins/solana.png d7615.png
get coins/bnb.png b5989.png
get portfolio-ring.svg 2f7a6.svg
get portfolio-wave.svg 7359d.svg
