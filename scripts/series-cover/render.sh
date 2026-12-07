#!/usr/bin/env bash
# Render a series cover to PNG: render.sh <cover-key> <out.png>
# Example: ./scripts/series-cover/render.sh jagillm-3 public/images/blog/building-jagillm-3-cover.png
set -euo pipefail
key=$1; out=$2
dir=$(cd "$(dirname "$0")" && pwd)
tmp=$(mktemp --suffix=.png)
google-chrome --headless=new --disable-gpu --hide-scrollbars --window-size=1600,900 \
	--virtual-time-budget=3000 --screenshot="$tmp" "file://$dir/cover.html#$key" 2>/dev/null
mkdir -p "$(dirname "$out")"
mv "$tmp" "$out"
chmod 644 "$out"
echo "$out"
