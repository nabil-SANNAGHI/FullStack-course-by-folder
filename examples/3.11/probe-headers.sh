#!/usr/bin/env bash
# file: examples/3.11/probe-headers.sh
# Usage (repository root): bash examples/3.11/probe-headers.sh
# Section 3.11.6: which responses carry four security headers when they are set (a) not
# at all, (b) in Proxy, (c) through headers() in next.config.ts. Port 3508. next.config.ts
# and proxy.ts are swapped in and restored on exit.
set -u
here="$(cd "$(dirname "$0")" && pwd)"
source "$here/probe-lib.sh"
cd "$here/deploy-app" || exit 1
V=variants/headers
orig=$(mktemp -d)
cp next.config.ts proxy.ts "$orig/"
reset() {
  stop_next
  rm -rf server.log .next
  cp "$orig/next.config.ts" next.config.ts
  cp "$orig/proxy.ts" proxy.ts
}
restore() { reset; rm -rf "$orig"; }
trap restore EXIT
need_install
free_port 3508
PORT=3508
KEYS="strict-transport-security x-content-type-options referrer-policy x-frame-options"

# check <label> <curl args...>: status, how many of the four headers, X-Powered-By.
check() {
  local label=$1 hdr n=0 k status pb
  shift
  hdr=$(curl -s -D - -o /dev/null --max-time 20 "$@")
  status=$(printf '%s' "$hdr" | head -1 | cut -d' ' -f2)
  for k in $KEYS; do
    printf '%s' "$hdr" | tr -d '\r' | grep -qi "^$k:" && n=$((n + 1))
  done
  pb=$(printf '%s' "$hdr" | tr -d '\r' | grep -i '^x-powered-by:' | tr 'A-Z' 'a-z')
  printf '%-22s %s  %s/4  %s\n' "$label" "$status" "$n" "${pb:-no x-powered-by}"
}

run_checks() {
  local chunk
  chunk=$(cd .next/static/chunks && ls | grep '\.js$' | sort | head -1)
  local base="http://localhost:$PORT"
  check "page /catalog" "$base/catalog"
  check "api /api/health" "$base/api/health"
  check "public file" "$base/products/tea-01.jpg"
  check "static chunk" "$base/_next/static/chunks/$chunk"
  check "image optimizer" "$base/_next/image?url=%2Fproducts%2Ftea-01.jpg&w=640&q=75"
  check "robots.txt" "$base/robots.txt"
  check "404 /nope" "$base/nope"
  check "proxy 400 (POST)" -X POST "$base/api/orders"
  check "proxy 302 /backoffice" "$base/backoffice"
}

echo "machine: $(nproc) cores, Node.js $(node -v)"
echo "date: $(date -u +%Y-%m-%d)"

for v in none proxy headers; do
  reset
  case $v in
    none) echo; echo "## no security headers set" ;;
    proxy)
      echo; echo "## set in proxy.ts on NextResponse.next()"
      cp $V/px/proxy.ts proxy.ts ;;
    headers)
      echo; echo "## set through headers() in next.config.ts, poweredByHeader: false"
      cp $V/hd/next.config.ts next.config.ts ;;
  esac
  build_quiet
  start_next $PORT
  run_checks
  if [ "$v" = headers ]; then
    echo '$ curl -sI /catalog | grep -i -E "strict|x-content|referrer|x-frame"'
    curl -sI "http://localhost:$PORT/catalog" | tr -d '\r' |
      grep -i -E '^(strict|x-content|referrer|x-frame)' | sort
  fi
  stop_next
done
