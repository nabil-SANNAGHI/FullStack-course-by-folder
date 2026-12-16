#!/usr/bin/env bash
# file: examples/3.11/probe-standalone.sh
# Usage (repository root): bash examples/3.11/probe-standalone.sh
# Section 3.11.2: the `standalone` output, run by hand with and without the copies of
# `public` and `.next/static`. Variant files are copied in with explicit cp lines and
# restored on exit. Every wait is bounded; only the servers this script started are
# killed, by process group. Ports 3501 and 3502.
set -u
here="$(cd "$(dirname "$0")" && pwd)"
source "$here/probe-lib.sh"
cd "$here/deploy-app" || exit 1
V=variants/standalone
orig=$(mktemp -d)
cp next.config.ts "$orig/next.config.ts"
tmp=$(mktemp -d)
restore() {
  stop_next
  cp "$orig/next.config.ts" next.config.ts
  rm -rf server.log .next "$orig" "$tmp"
}
trap restore EXIT
show() { echo "\$ $1"; eval "$1"; }
check_free() {
  if curl -s -o /dev/null --max-time 1 "http://127.0.0.1:$1/"; then
    echo "port $1 is already in use; stop that server first" >&2
    exit 1
  fi
}
# start_node <dir> <port>: run `node server.js` there in its own process group.
start_node() {
  check_free "$2"
  (
    cd "$1" || exit 1
    PORT=$2 HOSTNAME=127.0.0.1 setsid node server.js >"$1/server.log" 2>&1 &
    echo $! >"$1/pid"
  )
  SERVER_PGID=$(cat "$1/pid")
  wait_for "http://127.0.0.1:$2/api/health"
}
# cshow <format> <url> [shown-url]: print the curl command wrapped to two lines (with
# shown-url in place of the url when given, for names that change per build), run it.
cshow() {
  echo "\$ curl -s -o /dev/null -w '$1' \\"
  if [ -n "${3:-}" ]; then echo "    $3"; else echo "    '$2'"; fi
  curl -s -o /dev/null -w "$1" "$2"
}

echo "machine: $(nproc) cores, Node.js $(node -v)"
echo "date: $(date -u +%Y-%m-%d)"
rm -rf .next
echo '$ npm run build   # next.config.ts as shipped'
build_table >"$tmp/table-before.txt"
for d in node_modules; do
  du -sm "$d" | awk '{printf "%s: %d MB\n", $2, $1}'
done
du -sk public | awk '{printf "%s: %d KB\n", $2, $1}'
du -sk .next/static | awk '{printf "%s: %d KB\n", $2, $1}'
echo "node_modules entries: $(ls node_modules | wc -l)"
echo '$ cp variants/standalone/next.config.ts next.config.ts'
cp "$V/next.config.ts" next.config.ts
rm -rf .next
echo '$ npm run build   # output: "standalone"'
build_table >"$tmp/table-after.txt"
diff "$tmp/table-before.txt" "$tmp/table-after.txt" && echo "route table: unchanged"
show "ls .next/standalone"
show "ls .next/standalone/node_modules .next/standalone/node_modules/@next"
show "find .next/standalone -type f | wc -l"
show "du -sk .next/standalone | awk '{print \$1, \"KB\"}'"
show "sed -n '1,3p;12,16p' .next/standalone/server.js"
show "ls .next/standalone/public .next/standalone/.next/static 2>&1 | head -3"

echo '$ cp -r .next/standalone/. "$RUN"'
echo '$ cp -r public "$RUN" && cp -r .next/static "$RUN/.next"'
RUN="$tmp/run"; BARE="$tmp/bare"
mkdir -p "$RUN" "$BARE"
cp -r .next/standalone/. "$RUN"
cp -r .next/standalone/. "$BARE"
cp -r public "$RUN/"
cp -r .next/static "$RUN/.next/"
IMG3501="localhost:3501/_next/image?url=%2Fproducts%2Ftea-01.jpg&w=640&q=75"
IMG3502="localhost:3502/_next/image?url=%2Fproducts%2Ftea-01.jpg&w=640&q=75"
CHUNK=$(ls .next/static/chunks/*.js | head -n 1 | sed 's#^.next/##')
echo '$ CHUNK=$(ls .next/static/chunks/*.js | head -n 1 | sed "s#^.next/##")'
echo '$ cd "$RUN" && PORT=3501 HOSTNAME=127.0.0.1 node server.js'
start_node "$RUN" 3501
sed 's/\x1b\[[0-9;]*m//g; /Running next.config/d' "$RUN/server.log"
for p in /api/health /catalog /catalog/tea-01 /products/tea-01.jpg /robots.txt /nope; do
  cshow '%{http_code} %{size_download}\n' "localhost:3501$p"
done
cshow '%{http_code}\n' "localhost:3501/_next/$CHUNK" '"localhost:3501/_next/$CHUNK"'
echo "\$ curl -s -D - -o /dev/null \\"
echo '    localhost:3501/_next/$CHUNK | grep -i '"'"'^cache-control'"'"
curl -s -D - -o /dev/null "localhost:3501/_next/$CHUNK" | grep -i '^cache-control'
cshow '%{http_code} %{content_type}\n' "$IMG3501"
stop_next
echo '$ cd "$BARE" && PORT=3502 HOSTNAME=127.0.0.1 node server.js   # no copies'
start_node "$BARE" 3502
for p in /api/health /catalog /products/tea-01.jpg; do
  cshow '%{http_code}\n' "localhost:3502$p"
done
cshow '%{http_code}\n' "localhost:3502/_next/$CHUNK" '"localhost:3502/_next/$CHUNK"'
cshow '%{http_code}\n' "$IMG3502"
