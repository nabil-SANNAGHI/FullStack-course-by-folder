#!/usr/bin/env bash
# file: examples/3.11/probe-lab-b.sh
# Usage (repository root): bash examples/3.11/probe-lab-b.sh
# Section 3.11.11 (Lab B) on the real acme-orders/web-next: the TS5097 failure, the
# lab build under `next start` (port 3525) with scripts/probe.sh, five security headers
# on nine kinds of response, APP_ENV=production with no variables (3526), with a short
# secret (3527) and with obviously fake valid values (3528), and the 0-violation check
# in real Chrome (csp.mjs). No Docker. Restores tsconfig.json; removes .next and
# server.log. Never prints a variable's value. Display only: long lines are wrapped
# (fold, sed) and the hook error prefix is shortened to (hook).
set -u
here="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$here/../.." && pwd)"
source "$here/probe-lib.sh"
export PLAYWRIGHT_DIR="${PLAYWRIGHT_DIR:-/opt/node-tools/node_modules/playwright}"
cd "$root/acme-orders/web-next" || exit 1
tmp=$(mktemp -d)
cp tsconfig.json "$tmp/tsconfig.json"
SERVER_PGID=
cleanup() {
  stop_next
  cp "$tmp/tsconfig.json" tsconfig.json
  rm -rf .next server.log "$tmp"
}
trap cleanup EXIT
need_install
for p in 3525 3526 3527 3528; do free_port "$p"; done
FAKE_SECRET="fake-lab-value-not-a-secret-0123456789"
FAKE_KEY="sk_fake_lab_value"
KEYS="strict-transport-security x-content-type-options referrer-policy x-frame-options content-security-policy"

check() { # check <label> <curl args...>: status, how many of five headers, X-Powered-By
  local label=$1 hdr n=0 k status pb
  shift
  hdr=$(curl -s -D - -o /dev/null --max-time 20 "$@")
  status=$(printf '%s' "$hdr" | head -1 | cut -d' ' -f2)
  for k in $KEYS; do
    printf '%s' "$hdr" | tr -d '\r' | grep -qi "^$k:" && n=$((n + 1))
  done
  pb=$(printf '%s' "$hdr" | tr -d '\r' | grep -i '^x-powered-by:' | tr 'A-Z' 'a-z')
  printf '%-22s %s  %s/5  %s\n' "$label" "$status" "$n" "${pb:-no x-powered-by}"
}
register_lines() { # the lines of server.log that name the environment, trimmed
  sed 's/\x1b\[[0-9;]*m//g' server.log | grep -E 'Invalid environment|register: environment|Failed to' |
    sed 's/An error occurred while loading instrumentation hook/(hook)/' |
    cut -c1-88 | sort -u
}
health() { curl -s -o /dev/null --max-time 10 -w '%{http_code}' "http://localhost:$1/api/health"; }
alive() { ps -p "$SERVER_PGID" >/dev/null 2>&1 && echo alive || echo exited; }

echo "machine: $(nproc) cores, Node.js $(node -v)"
echo "date: $(date -u +%Y-%m-%d)"
echo "next: $(node -p "require('next/package.json').version")"
echo "zod: $(node -p "require('zod/package.json').version")"

echo
echo "## The type-check trap"
grep -v allowImportingTsExtensions "$tmp/tsconfig.json" >tsconfig.json
echo '$ npx tsc -p . --noEmit   (tsconfig.json without allowImportingTsExtensions)'
timeout 300 npx tsc -p . --noEmit | fold -s -w 86 | sed 's/ *$//'
echo "exit code: ${PIPESTATUS[0]}"
cp "$tmp/tsconfig.json" tsconfig.json
echo '$ npx tsc -p . --noEmit   (with it)'
timeout 300 npx tsc -p . --noEmit && echo "(no output)"

echo
echo "## The lab build, next start, no variables"
build_quiet
echo "build: ok (no APP_ENV, no secrets set)"
start_next 3525
echo '$ bash scripts/probe.sh http://localhost:3525'
bash scripts/probe.sh http://localhost:3525
echo "exit code: $?"
echo "register lines: $(register_lines | tr '\n' '|')"
chunk=$(cd .next/static/chunks && ls | grep '\.js$' | sort | head -1)
b=http://localhost:3525
echo '$ headers on nine kinds of response (five security headers expected)'
check "page /catalog" "$b/catalog"
check "api /api/health" "$b/api/health"
check "public file" "$b/products/tea-01.jpg"
check "static chunk" "$b/_next/static/chunks/$chunk"
check "image optimizer" "$b/_next/image?url=%2Fproducts%2Ftea-01.jpg&w=640&q=75"
check "robots.txt" "$b/robots.txt"
check "404 /nope" "$b/nope"
check "proxy 400 (POST)" -X POST "$b/api/orders"
check "proxy 302 /backoffice" "$b/backoffice"
echo '$ curl -sI /catalog | grep -i content-security-policy'
curl -sI "$b/catalog" | tr -d '\r' | grep -i '^content-security-policy' | fold -s -w 86 | sed 's/ *$//'
echo '$ node csp.mjs (real Chrome, the lab build)'
node "$here/csp.mjs" "$b" /catalog /catalog/tea-01 /cart /sign-in |
  sed -E 's/ (console\[)/\n    \1/'
stop_next

echo
echo "## APP_ENV=production, no other variable"
APP_ENV=production start_next 3526
sleep 2
echo "register lines:"
register_lines
echo "process: $(alive)"
echo "/api/health: $(health 3526)"
stop_next

echo
echo "## APP_ENV=production, SESSION_SECRET too short"
APP_ENV=production SESSION_SECRET=short-value PAYMENT_KEY=$FAKE_KEY start_next 3527
sleep 2
echo "register lines:"
register_lines
echo "value in log: $(grep -c 'short-value' server.log)"
echo "/api/health: $(health 3527)"
stop_next

echo
echo "## APP_ENV=production, fake valid values"
APP_ENV=production SESSION_SECRET=$FAKE_SECRET PAYMENT_KEY=$FAKE_KEY start_next 3528
sleep 2
echo "register lines:"
register_lines
echo "process: $(alive)"
echo "/api/health: $(health 3528)"
echo "values in log: $(grep -c -e "$FAKE_SECRET" -e "$FAKE_KEY" server.log)"
echo '$ bash scripts/probe.sh http://localhost:3528'
bash scripts/probe.sh http://localhost:3528
echo "exit code: $?"
stop_next
