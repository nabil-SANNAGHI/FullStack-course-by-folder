#!/usr/bin/env bash
# file: examples/3.10/probe-cls.sh
# Usage (repository root): bash examples/3.10/probe-cls.sh
# Section 3.10.7: layout shift of the product page in six states (shipped, a fallback
# that reserves the space, a fallback twice as tall as needed, an image with no
# dimensions, the Inter font with and without adjustFontFallback), 20 fresh loads each,
# unthrottled and throttled (CDP), plus the web-vitals attribution build's CLS culprit.
# Variant files are copied in with explicit cp lines and restored on exit. Every wait
# is bounded; only the server this script started is killed. Port 3488.
set -u
here="$(cd "$(dirname "$0")" && pwd)"
source "$here/probe-lib.sh"
cd "$here/perf-app" || exit 1
V=../variants
PORT=3488
export PLAYWRIGHT_DIR="${PLAYWRIGHT_DIR:-/opt/node-tools/node_modules/playwright}"
export CHROME_PATH="${CHROME_PATH:-/usr/bin/google-chrome}"
[ -x "$CHROME_PATH" ] || { echo "CHROME_PATH is not executable: $CHROME_PATH" >&2; exit 1; }
tmp=$(mktemp -d)
orig=$(mktemp -d)
page="app/(shop)/catalog/[sku]/page.tsx"
cp src/ui/ProductImage.tsx "$orig/ProductImage.tsx"
cp "$page" "$orig/page.tsx"
cp app/layout.tsx "$orig/layout.tsx"
cp app/globals.css "$orig/globals.css"
restore() {
  stop_next
  cp "$orig/ProductImage.tsx" src/ui/ProductImage.tsx
  cp "$orig/page.tsx" "$page"
  cp "$orig/layout.tsx" app/layout.tsx
  cp "$orig/globals.css" app/globals.css
  rm -rf server.log .next "$tmp" "$orig"
}
trap restore EXIT
show() { echo "\$ $1"; eval "$1"; }

echo "machine: $(nproc) cores, Node.js $(node -v), $("$CHROME_PATH" --version | sed "s/ *\$//")"
echo "date: $(date -u +%Y-%m-%d)"
(cd "$tmp" && timeout 120 npm pack web-vitals@6.2.3 --silent >/dev/null \
  && tar xzf web-vitals-6.2.3.tgz) || { echo "npm pack failed" >&2; exit 1; }
export ATTR_JS="$tmp/package/dist/web-vitals.attribution.iife.js"
echo "ATTR_JS: web-vitals@6.2.3 dist/web-vitals.attribution.iife.js (npm pack)"

URL="http://localhost:$PORT/catalog/tea-01"

fontcss() { # the generated fallback faces and the class rule, from the built CSS
  show "css=\$(find .next/static -name '*.css' | head -1)"
  show "grep -c 'font-family' app/globals.css"
  show "grep -o '@font-face{[^}]*Fallback[^}]*}' \$css | tr ';' '\\n'"
  show "grep -o '[A-Za-z0-9_]*className{[^}]*}' \$css"
}

state() { # state <label> [font]: build, start, measure, stop
  echo "=== $1"
  rm -rf .next
  build_quiet
  start_next "$PORT"
  [ "${2:-}" = font ] && fontcss
  show "node cls-runs.mjs $URL 20"
  show "node cls-runs.mjs $URL 20 --slow"
  stop_next
}

echo "=== routes without the late footer (3 loads each)"
rm -rf .next
build_quiet
start_next "$PORT"
for route in / /catalog; do
  show "node cls-runs.mjs http://localhost:$PORT$route 3 | head -4"
done
echo "=== document order in the shipped HTML (byte offset, text)"
show "curl -s localhost:$PORT/catalog/tea-01 | grep -boE 'Loading|<footer|<main' | head -3"
echo "=== attribution build, shipped page (CLS part of run 1)"
show "node attr.mjs $URL 1 | sed -n '/^run 1 CLS/,\$p'"
stop_next

state "shipped: one-line fallback"
show "cp $V/cls-fix/page.tsx 'app/(shop)/catalog/[sku]/page.tsx'"
state "fallback that reserves the second line"
show "cp $V/cls-tall/page.tsx 'app/(shop)/catalog/[sku]/page.tsx'"
state "fallback twice as tall as the content"
cp "$orig/page.tsx" "$page"
echo "(the product page is back to the shipped file)"
show "cp $V/cls-img/ProductImage.tsx src/ui/ProductImage.tsx"
state "image with no width, height or fill"
cp "$orig/ProductImage.tsx" src/ui/ProductImage.tsx
echo "(src/ui/ProductImage.tsx is back to the shipped file)"
show "cp $V/cls-font/globals.css app/globals.css"
state "text in Inter (body font-family removed), adjusted fallback" font
show "cp $V/cls-font-noadjust/layout.tsx app/layout.tsx"
state "text in Inter, adjustFontFallback: false" font
