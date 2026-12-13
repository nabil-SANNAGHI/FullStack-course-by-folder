#!/usr/bin/env bash
# file: examples/3.10/probe-html.sh
# Usage (repository root): bash examples/3.10/probe-html.sh
# Section 3.10.5: the build route table (no size column), the headers and the streamed
# HTML of the product page, gzip on and off, and the script bytes per route. Every wait
# is bounded; only the server this script started is killed. Port 3485.
set -u
here="$(cd "$(dirname "$0")" && pwd)"
source "$here/probe-lib.sh"
cd "$here/perf-app" || exit 1
PORT=3485
trap 'stop_next; rm -rf server.log .next' EXIT
show() { echo "\$ $1"; eval "$1"; }

echo "machine: $(nproc) cores, Node.js $(node -v)"
echo "date: $(date -u +%Y-%m-%d)"
rm -rf .next
echo '$ npm run build'
build_table
start_next "$PORT"
show "curl -s -D - -o /dev/null localhost:$PORT/catalog/tea-01 | grep -iE '^(x-nextjs|cache)'"
show "node html-stream.mjs http://localhost:$PORT/catalog/tea-01"
for enc in identity gzip; do
  show "curl -s -H 'Accept-Encoding: $enc' localhost:$PORT/catalog | wc -c"
done
show "node route-bytes.mjs http://localhost:$PORT / /cart /catalog/tea-01 /catalog"
