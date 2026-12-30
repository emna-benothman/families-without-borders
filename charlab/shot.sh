#!/bin/sh
# Headless-Chrome screenshot of a lab page (development only).
# usage: sh charlab/shot.sh "<url path and query>" <out.png> [width] [height] [budget_ms]
URL="http://127.0.0.1:8061/$1"; OUT="$(realpath -m "$2")"; W="${3:-1600}"; H="${4:-1000}"; B="${5:-60000}"
CHROME="/c/Program Files/Google/Chrome/Application/chrome.exe"
PROFILE="$(cygpath -w "${TEMP:-/tmp}")\\charlab-chrome"
"$CHROME" --headless=new --disable-gpu-sandbox --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist \
  --user-data-dir="$PROFILE" --hide-scrollbars --window-size="$W,$H" --virtual-time-budget="$B" \
  --screenshot="$(cygpath -w "$OUT")" "$URL" 2>/dev/null
