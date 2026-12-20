#!/usr/bin/env bash
# Takes a screenshot of the book with headless Chrome, cropped to the requested size.
# Usage: tools/shot.sh <name> <width> <height> [querystring]
# Output: shots/<name>.png (override the folder with BOOK_SHOTS_DIR). Override the
# browser with CHROME=/path/to/chrome. Query strings for testing: p=<spread>,
# single=1 (one page per view), freeze=<ms>&dir=-1 (freeze the page turn).
set -euo pipefail

cd "$(dirname "$0")/.."
node build.js > /dev/null

NAME="${1:?usage: tools/shot.sh <name> <width> <height> [querystring]}"
WIDTH="${2:?missing width}"
HEIGHT="${3:?missing height}"
QUERY="${4:-}"
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
OUT="${BOOK_SHOTS_DIR:-$PWD/shots}"
# Headless Chrome counts about 87 px of window chrome in --window-size.
WINDOW_HEIGHT=$((HEIGHT + 87))

mkdir -p "$OUT"
"$CHROME" --headless=new --disable-gpu --hide-scrollbars --no-first-run --no-default-browser-check \
  --window-size="${WIDTH},${WINDOW_HEIGHT}" --virtual-time-budget=5000 \
  --screenshot="$OUT/$NAME.png" "file://$PWD/index.html?${QUERY}" > /dev/null 2>&1
if command -v sips > /dev/null 2>&1; then
  sips -c "$HEIGHT" "$WIDTH" --cropOffset 0 0 "$OUT/$NAME.png" > /dev/null 2>&1
fi
echo "$OUT/$NAME.png"
