#!/usr/bin/env bash
# Referrals page (Figma 76:1636). Run from the Wallecta repo root.
# Figma links expire 7 days after 2026-12-10. If one has, re-run get_design_context on the frame for fresh links.
set -euo pipefail
d=client/public/images/referrals
base=https://www.figma.com/api/mcp/asset/1cfe5ce3-ddc8-4453-98a4-25dea25ae063
mkdir -p "$d"
# get <save-as> <figma-file>; fails loudly if the download is empty or not an SVG.
get() {
  curl -fsSL "$base/$2" -o "$d/$1"
  head -c 300 "$d/$1" | grep -q "<svg" || { echo "FAILED $1 (not an SVG; link expired?)" >&2; rm -f "$d/$1"; exit 1; }
  echo "ok $1"
}
get user-group.svg b78a2cfcdf668816.svg   # 76:1836 Total Referrals icon, 48x48
get money-bag.svg 50091a9c5ca0d23f.svg    # 76:1824 Total Earned icon, 48x48
