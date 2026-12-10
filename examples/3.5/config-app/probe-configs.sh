#!/usr/bin/env bash
# file: examples/3.5/config-app/probe-configs.sh
# Usage: bash examples/3.5/config-app/probe-configs.sh <variant>
# Copies variants/<variant>.tsx to app/page.tsx and builds with cacheComponents on.
# The mock API runs during the build only for cached-static, whose prerender needs it.
# Fetch, remote, seconds and private variants start the mock after the build, then
# start `next start` and read the page.
set -u
cd "$(dirname "$0")"
variant="$1"
rm -rf .next
cp "variants/$variant.tsx" app/page.tsx
mock=""
if [ "$variant" = "cached-static" ]; then
  node ../../3.4/mock-api.mjs >/dev/null 2>&1 &
  mock=$!
fi
trap 'kill $mock 2>/dev/null; pkill -f next-server; true' EXIT
echo "\$ npm run build   # app/page.tsx is variants/$variant.tsx"
npm run build 2>&1 | sed 's/\x1b\[[0-9;]*m//g' | grep -v "Generating static\|^$" \
  | sed -n '/Creating/,$p'
read_page() {
  curl -s http://localhost:3147/ | grep -o 'data-counter="[0-9]*"\|data-tenant="[a-z]*"'
}
start() {
  if [ -z "$mock" ]; then
    node ../../3.4/mock-api.mjs >/dev/null 2>&1 &
    mock=$!
  fi
  npx next start -p 3147 >/dev/null 2>&1 &
  sleep 3
}
case "$variant" in
  fetch-*|remote)
    start
    echo "\$ curl -s localhost:3147/  (three times, 3 seconds apart)"
    for i in 1 2 3; do read_page; sleep 3; done
    ;;
  seconds)
    start
    echo "\$ curl -s localhost:3147/  (twice, then after 3 seconds, then again)"
    read_page; read_page; sleep 3; read_page; read_page
    ;;
  private)
    start
    echo "\$ curl -s -H 'Cookie: tenant=...' localhost:3147/"
    for t in acme acme globex; do
      printf '%s -> ' "$t"
      curl -s -H "Cookie: tenant=$t" http://localhost:3147/ | grep -o 'data-tenant="[a-z]*"'
    done
    ;;
esac
