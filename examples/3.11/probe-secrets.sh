#!/usr/bin/env bash
# file: examples/3.11/probe-secrets.sh
# Usage (repository root): bash examples/3.11/probe-secrets.sh
# Section 3.11.5: three ways a secret reaches (or fails to reach) a Client Component,
# taint, and a register() that throws. Fake values only. Port 3507. Variant files are
# copied in and removed again on exit.
set -u
here="$(cd "$(dirname "$0")" && pwd)"
source "$here/probe-lib.sh"
cd "$here/deploy-app" || exit 1
V=variants/secrets
orig=$(mktemp -d)
cp next.config.ts "$orig/next.config.ts"
tmp=$(mktemp -d)
reset() {
  stop_next
  rm -rf app/leak app/taint src/shop/paymentKey.ts instrumentation.ts src/config \
    server.log .next
  cp "$orig/next.config.ts" next.config.ts
}
restore() { reset; rm -rf "$orig" "$tmp"; }
trap restore EXIT
need_install
free_port 3507
clean() { sed 's/\x1b\[[0-9;]*m//g'; }
# build <label> [VAR=value...]: build quietly; print the status line.
build() {
  if timeout 600 env "${@:2}" npm run build >"$tmp/build.txt" 2>&1; then
    echo "build: passed"
  else
    echo "build: FAILED"
  fi
}

echo "machine: $(nproc) cores, Node.js $(node -v)"
echo "date: $(date -u +%Y-%m-%d)"
echo "\$ ls node_modules | grep -c server-only"
ls node_modules | grep -c '^server-only$'

echo
echo "## server-only"
reset
cp -r $V/guard/app/. app/
cp -r $V/guard/src/. src/
echo '$ npm run build   # Badge.tsx ("use client") imports src/shop/paymentKey.ts'
build x PAYMENT_KEY=sk_fake_key_0001
clean <"$tmp/build.txt" | grep -E 'Turbopack build failed|^Error:' | fold -s -w 86 |
  sed '/^[A-Za-z]/!s/^/  /;s/ $//'
echo '$ (first Import traces block, from the build output)'
clean <"$tmp/build.txt" | sed -n '/Import traces/,/Client Component SSR/p' | head -6
echo '$ npx tsc --noEmit; echo $?'
npx tsc --noEmit >/dev/null 2>&1
echo $?

echo
echo "## plain process.env"
reset
cp -r $V/plain/app/. app/
echo '$ PAYMENT_KEY=sk_fake_key_0002 npm run build'
build x PAYMENT_KEY=sk_fake_key_0002
echo '$ grep -rl sk_fake_key_0002 .next/static | wc -l'
grep -rl sk_fake_key_0002 .next/static | wc -l
echo '$ grep -rl sk_fake_key_0002 .next/server | wc -l'
grep -rl sk_fake_key_0002 .next/server | wc -l
echo '$ grep -rho "env.PAYMENT_KEY??\"unset\"" .next/static | head -1'
grep -rho 'env.PAYMENT_KEY??"unset"' .next/static | head -1
echo '$ PAYMENT_KEY=sk_fake_key_0002 next start; curl /leak'
PAYMENT_KEY=sk_fake_key_0002 start_next 3507
curl -s localhost:3507/leak | sed 's/<!-- -->//g' | grep -o 'key: [^<]*' | head -1
stop_next

echo
echo "## NEXT_PUBLIC_ prefix"
reset
cp -r $V/public/app/. app/
echo '$ NEXT_PUBLIC_PAYMENT_KEY=sk_fake_key_0003 npm run build'
build x NEXT_PUBLIC_PAYMENT_KEY=sk_fake_key_0003
echo '$ grep -rl sk_fake_key_0003 .next/static | wc -l'
grep -rl sk_fake_key_0003 .next/static | wc -l
echo '$ next start; curl /leak'
start_next 3507
curl -s localhost:3507/leak | sed 's/<!-- -->//g' | grep -o 'key: [^<]*' | head -1
stop_next

echo
echo "## taint"
reset
cp -r $V/taint/app/. app/
cp $V/taint/next.config.ts next.config.ts
echo '$ npm run build   # experimental: { taint: true }'
build x PAYMENT_KEY=sk_fake_key_0004
clean <"$tmp/build.txt" | grep -E 'Experiments|taint'
echo '$ PAYMENT_KEY=sk_fake_key_0004 next start; curl -i /taint'
PAYMENT_KEY=sk_fake_key_0004 start_next 3507
curl -s -o "$tmp/taint.html" -w 'HTTP %{http_code}\n' localhost:3507/taint
echo '$ grep -c sk_fake_key_0004 taint.html'
grep -c sk_fake_key_0004 "$tmp/taint.html"
echo '$ grep -E "Error|digest" server.log'
clean <server.log | grep -E 'Error' | sed 's/digest: .*/digest: <varies>/' | head -2
stop_next

echo
echo "## register() that throws"
reset
cp -r $V/fail/src/. src/
cp $V/fail/instrumentation.ts instrumentation.ts
echo '$ npm run build   # no variables set'
build x
echo '$ next start   # no variables set'
start_next 3507
clean <server.log | grep -m1 '^Error:' | fold -s -w 86 | sed '2,$s/^/  /;s/ $//'
echo '$ curl -s -o /dev/null -w "%{http_code}" /api/health'
curl -s -o /dev/null -w '%{http_code}\n' localhost:3507/api/health
echo '$ curl -s -o /dev/null -w "%{http_code}" /catalog /   # two more routes'
for route in /catalog /; do
  curl -s -o /dev/null -w '%{http_code}\n' "localhost:3507$route"
done
echo '$ grep -n -E "Ready|Failed to prepare" server.log | cut -c1-60   # order in the log'
clean <server.log | grep -n -E 'Ready|Failed to prepare' | cut -c1-60 | head -4
echo '$ ps -p <pid>   # is the process still alive?'
if ps -p "$SERVER_PGID" >/dev/null; then echo "process: alive"; else echo "process: gone"; fi
stop_next
rm -f server.log
echo '$ SESSION_SECRET=<32 chars> PAYMENT_KEY=sk_fake_key_0005 next start'
SESSION_SECRET=0123456789abcdef0123456789abcdef PAYMENT_KEY=sk_fake_key_0005 \
  start_next 3507
clean <server.log | grep -E 'register'
curl -s -o /dev/null -w '%{http_code}\n' localhost:3507/api/health
stop_next
