#!/usr/bin/env bash
# file: examples/3.9/exercises/ex-allow/probe-allow.sh
# Usage (repository root): bash examples/3.9/exercises/ex-allow/probe-allow.sh [config]
# Default config: ex-allow/next.config.ts (the starter). Port 3395.
# Section 3.9.13: build examples/3.9/image-app with your config, add a temporary
# public/banners/sale.jpg, ask the optimizer six URLs and compare each status with the
# wanted one. Exit 0 when all six match, 1 otherwise. Everything is restored on exit.
set -u
set -o pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
CONFIG="$(realpath "${1:-$HERE/next.config.ts}")"
cd "$HERE/../../image-app"
source ../probe-lib.sh
PORT=3395
trap 'stop_next; rm -rf server.log .next out.bin public/banners
  cp variants/config-default.ts next.config.ts' EXIT
rm -rf server.log .next out.bin public/banners
mkdir public/banners
cp public/products/tea-01.jpg public/banners/sale.jpg
cp "$CONFIG" next.config.ts
build_quiet
start_next "$PORT"

failures=0
export ASK_PORT=$PORT
source ./ask.sh
check() {  # check <wanted status> <label> <query>
  local got
  got=$(ask "$3" | head -1 | cut -d' ' -f1)
  printf '%s -> %s (wanted %s)\n' "$2" "$got" "$1"
  [ "$got" = "$1" ] || failures=$((failures + 1))
}
check 200 "/products/tea-01.jpg q=75" 'url=%2Fproducts%2Ftea-01.jpg&w=640&q=75'
check 200 "/banners/sale.jpg q=75" 'url=%2Fbanners%2Fsale.jpg&w=640&q=75'
check 400 "/banners/sale.jpg?v=2 q=75" 'url=%2Fbanners%2Fsale.jpg%3Fv%3D2&w=640&q=75'
check 400 "/favicon.ico q=75" 'url=%2Ffavicon.ico&w=640&q=75'
check 200 "/banners/sale.jpg q=90" 'url=%2Fbanners%2Fsale.jpg&w=640&q=90'
check 400 "/banners/sale.jpg q=80" 'url=%2Fbanners%2Fsale.jpg&w=640&q=80'
echo "mismatches: $failures"
[ "$failures" -eq 0 ]
