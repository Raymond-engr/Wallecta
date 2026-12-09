#!/usr/bin/env bash
# Run from the Wallecta repo root. Figma links expire 7 days after 2026-12-09.
# Figma frames 54:5326 (dark) and 54:5413 (light): "Trusted by millions" + testimonials.
set -euo pipefail
base=https://www.figma.com/api/mcp/asset/4095065c-399a-4444-97f8-e90dc7d711eb
d=client/public/images/landing/testimonials
mkdir -p "$d/icons"
get() { curl -fsSL "$base/$2" -o "$d/$1" && echo "ok $1"; }
# Photos (round, drawn 64 x 64) and the rating star (24 x 24)
get albert.png 0db12.png
get cosmos.png ecc0c.png
get rita.png 22139.png
get star.png f3cee.png
# Figures row icons (user and transfer reuse landing/how-it-works/*.svg)
get icons/globe.svg 15fba.svg
get icons/chat.svg ec274.svg
