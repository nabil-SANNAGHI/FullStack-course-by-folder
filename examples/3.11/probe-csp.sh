#!/usr/bin/env bash
# file: examples/3.11/probe-csp.sh
# Usage (repository root): bash examples/3.11/probe-csp.sh
# Section 3.11.7: five Content-Security-Policy variants of the deploy app, each built and
# opened in real Chrome through csp.mjs. Port 3509. next.config.ts and proxy.ts are
# swapped in and restored on exit.
set -u
here="$(cd "$(dirname "$0")" && pwd)"
source "$here/probe-lib.sh"
export PLAYWRIGHT_DIR="${PLAYWRIGHT_DIR:-/opt/node-tools/node_modules/playwright}"
cd "$here/deploy-app" || exit 1
V=variants/csp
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
free_port 3509
PORT=3509
PAGES="/catalog /catalog/tea-01 /cart /sign-in"

echo "machine: $(nproc) cores, Node.js $(node -v)"
echo "date: $(date -u +%Y-%m-%d)"

for v in ns in self ro sri; do
  reset
  case $v in
    ns) echo; echo "## nonce in proxy.ts (the shipped recipe)"
        cp $V/ns/proxy.ts proxy.ts ;;
    in) echo; echo "## headers(): script-src 'self' 'unsafe-inline'"
        cp $V/in/next.config.ts next.config.ts ;;
    self) echo; echo "## headers(): script-src 'self'"
        cp $V/self/next.config.ts next.config.ts ;;
    ro) echo; echo "## headers(): Content-Security-Policy-Report-Only, script-src 'self'"
        cp $V/ro/next.config.ts next.config.ts ;;
    sri) echo; echo "## experimental.sri sha256 and script-src 'self'"
        cp $V/sri/next.config.ts next.config.ts ;;
  esac
  table=$(build_table) || exit 1
  printf '%s\n' "$table" | grep -E "/(catalog|cart|sign-in)( |\$)|/catalog/"
  start_next $PORT
  curl -sI "http://localhost:$PORT/catalog" | tr -d '\r' |
    grep -i '^content-security-policy' | cut -c1-70
  html=$(curl -s "http://localhost:$PORT/catalog")
  tags=$(printf '%s' "$html" | grep -o '<script[^>]*>')
  echo "/catalog HTML: $(printf '%s\n' "$tags" | wc -l) script tags," \
    "$(printf '%s\n' "$tags" | grep -c ' nonce=') with nonce," \
    "$(printf '%s\n' "$tags" | grep -c ' integrity=') with integrity"
  node "$here/csp.mjs" "http://localhost:$PORT" $PAGES
  stop_next
done
