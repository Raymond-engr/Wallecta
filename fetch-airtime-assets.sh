#!/usr/bin/env bash
# Airtime & Data page (Figma 77:3015, file QOO2CoD2JYMiHX3jEChfoX). Run from the Wallecta repo root.
# Figma links expire 7 days after 2026-12-10. If one has, re-run get_design_context on the frame for fresh links.
set -euo pipefail
base=https://www.figma.com/api/mcp/asset/47bedbe1-dcaa-4b0a-9805-6ffaee7210bc
d=client/public/images/airtime
mkdir -p "$d/networks" "$d/flags"
# get <save-as> <figma-file>; fails loudly if the download is empty or not a PNG.
get() {
  curl -fsSL "$base/$2" -o "$d/$1"
  head -c 8 "$d/$1" | grep -aq PNG || { echo "FAILED $1 (not a PNG; link expired?)" >&2; rm -f "$d/$1"; exit 1; }
  echo "ok $1"
}
get networks/mtn.png 8205d36f3199d892.png     # "image 42", 77:3310, MTN logo on a yellow circle
get networks/airtel.png f79a3775ffc17877.png  # "image 41", 77:3299, Airtel logo on a red circle
get networks/glo.png dd2cdefe5348d685.png     # "image 43", 77:3321, Glo logo
get networks/9mobile.png 6c2714408f3f5f74.png # "image 44", 77:3433, 9mobile logo on a dark green circle
get flags/ng.png 79a9053c06577609.png         # "Nigeria", 77:3405, flag drawn at 18 x 18
