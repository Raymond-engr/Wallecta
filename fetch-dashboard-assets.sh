#!/usr/bin/env bash
# Run from the Wallecta repo root. Figma links expire 7 days after 2026-12-08.
set -euo pipefail
base=https://www.figma.com/api/mcp/asset/08409449-cc1f-41ec-a4ea-b267c28f4721
d=client/public/images/dashboard
mkdir -p "$d/brands"
get() { curl -fsSL "$base/$2" -o "$d/$1" && echo "ok $1"; }
get hero-phone.png abedd.png
get kyc-shield.png 6119a.png
get brands/spotify.png 6baaa.png
get brands/bitcoin.png cee77.png
get brands/amazon.svg 6659a.svg
get overview-chart.svg 3576e.svg
