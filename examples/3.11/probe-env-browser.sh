#!/usr/bin/env bash
# file: examples/3.11/probe-env-browser.sh
# Usage (repository root): bash examples/3.11/probe-env-browser.sh
# Needs PLAYWRIGHT_DIR (default: /opt/node-tools/node_modules/playwright) and Chrome
# (CHROME_PATH, default /usr/bin/google-chrome). No Docker. Ports 3550 and 3551.
# Section 3.11.4 and 3.11.5: what a prerendered read shows in the HTML markup, in the
# RSC payload of the same response, and in real Chrome after hydration.
set -u
here="$(cd "$(dirname "$0")" && pwd)"
source "$here/probe-lib.sh"
export PLAYWRIGHT_DIR="${PLAYWRIGHT_DIR:-/opt/node-tools/node_modules/playwright}"
cd "$here/deploy-app" || exit 1
orig=$(mktemp -d)
cp next.config.ts "$orig/next.config.ts"
tmp=$(mktemp -d)
restore() {
  stop_next
  rm -rf app/env-probe app/api/dotenv app/ex-env app/leak .env.local server.log .next \
    "$orig/x" "$tmp"
  cp "$orig/next.config.ts" next.config.ts
  rm -rf "$orig"
}
trap restore EXIT
need_install
free_port 3550
free_port 3551
start_node() {
  local dir=$1 port=$2
  shift 2
  (
    cd "$dir" || exit 1
    env "$@" PORT="$port" HOSTNAME=127.0.0.1 setsid node server.js >"$dir/server.log" 2>&1 &
    echo $! >"$dir/pid"
  )
  SERVER_PGID=$(cat "$dir/pid")
  wait_for "http://127.0.0.1:$port/api/health"
}
# count <file> <text>: occurrences of the text in the saved HTTP response.
count() { grep -o "$2" "$1" | wc -l; }
# report <port> <path> <build> <run>: curl counts, then the Chrome lines.
report() {
  curl -s "localhost:$1$2" >"$tmp/page.html"
  echo "\$ curl -s localhost:$1$2 | sed 's/<!-- -->//g' | grep -o '<p>[a-z]*: [^<]*'"
  sed 's/<!-- -->//g' "$tmp/page.html" | grep -o '<p>[a-z]*: [^<]*' | sed 's/<p>//' |
    grep -v waiting
  echo "occurrences in the whole response: $3=$(count "$tmp/page.html" "$3")" \
    "$4=$(count "$tmp/page.html" "$4")"
  echo "\$ node examples/3.11/browser-lines.mjs http://localhost:$1$2"
  node "$here/browser-lines.mjs" "http://localhost:$1$2"
}

echo "machine: $(nproc) cores, Node.js $(node -v)"
echo "date: $(date -u +%Y-%m-%d)"
echo
echo "## Prerendered read: markup, RSC payload, browser"
cp -r variants/env/app/. app/
cp variants/env/next.config.ts next.config.ts
mkdir -p app/ex-env
cp "$here/exercises/ex-env/page.tsx" app/ex-env/page.tsx
rm -rf .next
echo '$ GREETING=build-a NEXT_PUBLIC_LABEL=label-a npm run build'
GREETING=build-a NEXT_PUBLIC_LABEL=label-a build_quiet
RUN="$tmp/run"
mkdir -p "$RUN"
cp -r .next/standalone/. "$RUN"
cp -r public "$RUN/"
cp -r .next/static "$RUN/.next/"
echo '$ cd "$RUN" && GREETING=run-b node server.js'
start_node "$RUN" 3550 GREETING=run-b
report 3550 /env-probe build-a run-b
report 3550 /ex-env build-a run-b
stop_next

echo
echo "## Plain process.env in a Client Component, server started WITHOUT the variable"
rm -rf app/env-probe app/ex-env .next
cp -r variants/secrets/plain/app/. app/
echo '$ PAYMENT_KEY=sk_fake_key_0002 npm run build'
PAYMENT_KEY=sk_fake_key_0002 build_quiet
echo '$ next start   # PAYMENT_KEY not set'
start_next 3551
curl -s localhost:3551/leak >"$tmp/leak.html"
echo "\$ curl -s localhost:3551/leak | grep -o sk_fake_key_0002 | wc -l"
count "$tmp/leak.html" sk_fake_key_0002
echo '$ node examples/3.11/browser-lines.mjs http://localhost:3551/leak'
node "$here/browser-lines.mjs" http://localhost:3551/leak
stop_next
