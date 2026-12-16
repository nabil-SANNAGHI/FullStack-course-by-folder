#!/usr/bin/env bash
# file: acme-orders/web-next/scripts/probe.sh
# Usage: bash scripts/probe.sh http://localhost:3000
# Ten checks against a running web-next; exit 0 when all pass, 1 otherwise.
set -u
base="${1:?usage: probe.sh <base-url>}"
fail=0
check() { # check <name> <condition: 0 = ok>
  if [ "$2" -eq 0 ]; then echo "ok   $1"; else echo "FAIL $1"; fail=1; fi
}
code() { curl -s -o /dev/null --max-time 10 -w '%{http_code}' "$base$1"; }
head_of() { curl -s -D - -o /dev/null --max-time 10 "$base$1"; }
has() { grep -qi "$1"; } # has <pattern>: reads headers from stdin

chunk=$(curl -s --max-time 10 "$base/catalog" |
  grep -o '/_next/static/chunks/[^"]*\.js' | head -n 1)
img='/_next/image?url=%2Fproducts%2Ftea-01.jpg&w=640&q=75'

[ "$(code /api/health)" = 200 ]; check "health 200" $?
[ "$(code /catalog)" = 200 ]; check "catalog 200" $?
[ "$(code /nope)" = 404 ]; check "unknown path 404" $?
[ -n "$chunk" ] && [ "$(code "$chunk")" = 200 ]; check "static chunk 200" $?
head_of "$chunk" | has 'cache-control:.*immutable'; check "chunk is immutable" $?
[ "$(code "$img")" = 200 ]; check "image optimizer 200" $?
head_of /catalog | has '^content-security-policy:'; check "CSP on a page" $?
head_of /catalog | has '^strict-transport-security:'; check "HSTS on a page" $?
head_of "$chunk" | has '^x-content-type-options: nosniff'; check "nosniff on chunk" $?
! head_of /catalog | has '^x-powered-by:'; check "no X-Powered-By" $?
exit "$fail"
