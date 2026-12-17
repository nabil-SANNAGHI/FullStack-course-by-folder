#!/usr/bin/env bash
# file: examples/3.11/probe-instances.sh
# Usage (repository root): bash examples/3.11/probe-instances.sh
# Section 3.11.9: build ID, Server Actions encryption key, deploymentId, and nginx in
# front of a 5-tick stream. Ports 3513 and 3514 (Next.js), 3516 to 3520 (nginx, Docker
# host network), 3521 (deployment ID). The key value is never printed. Needs Docker.
set -u
here="$(cd "$(dirname "$0")" && pwd)"
source "$here/probe-lib.sh"
cd "$here/deploy-app" || exit 1
V=variants/instances
orig=$(mktemp -d)
cp next.config.ts "$orig/"
M=.next/server/server-reference-manifest.json
PGIDS=""
stop_all() { for g in $PGIDS; do kill -- "-$g" 2>/dev/null; done; PGIDS=""; }
restore() {
  stop_all
  docker stop acme-nginx-311 >/dev/null 2>&1
  docker rm acme-nginx-311 >/dev/null 2>&1
  rm -rf app/api/ticks server*.log build.log .next
  cp "$orig/next.config.ts" next.config.ts
  rm -rf "$orig"
}
trap restore EXIT
need_install
need_docker
for p in 3513 3514 3516 3517 3518 3519 3520 3521; do free_port $p; done

# build <config or ""> [VAR=value ...]: fresh build, with the ticks route in place.
build() {
  local cfg=$1; shift
  rm -rf .next app/api/ticks
  mkdir -p app/api/ticks
  cp "$V/ticks/route.ts" app/api/ticks/route.ts
  if [ -n "$cfg" ]; then cp "$V/$cfg" next.config.ts; else cp "$orig/next.config.ts" next.config.ts; fi
  if ! env "$@" timeout 600 npm run build >build.log 2>&1; then
    sed 's/\x1b\[[0-9;]*m//g' build.log | tail -30 >&2
    exit 1
  fi
}
up() {
  setsid node node_modules/next/dist/bin/next start -p "$1" >"$2" 2>&1 &
  PGIDS="$PGIDS $!"
  wait_for "http://localhost:$1/api/health"
}
key() { node -e 'console.log(JSON.parse(require("fs").readFileSync(process.argv[1],"utf8")).encryptionKey)' "$M"; }

echo "machine: $(nproc) cores, Node.js $(node -v)"
echo "date: $(date -u +%Y-%m-%d)"

echo; echo "## two builds of the same source, default settings"
build ""; id1=$(cat .next/BUILD_ID); k1=$(key)
build ""; id2=$(cat .next/BUILD_ID); k2=$(key)
echo "build 1 ID: $id1 (length ${#id1})"
echo "build 2 ID: $id2 (length ${#id2})"
[ "$k1" = "$k2" ] && echo "encryption keys: equal" || echo "encryption keys: different (length ${#k1} and ${#k2})"
up 3513 server.log   # build 2 stays up for the nginx tests below

echo; echo "## NEXT_SERVER_ACTIONS_ENCRYPTION_KEY set at build time (fake value)"
fake=$(printf 'acme-fake-key-0123456789abcdef!' | base64 | head -c 44)
stop_all
build "" "NEXT_SERVER_ACTIONS_ENCRYPTION_KEY=$fake"; kk=$(key)
[ "$kk" = "$fake" ] && echo "manifest key equals the variable: yes" || echo "manifest key equals the variable: no"

echo; echo "## generateBuildId from GIT_SHA, two builds"
build cfg-ids.ts GIT_SHA=abc1234; echo "build 1 ID: $(cat .next/BUILD_ID)"
build cfg-ids.ts GIT_SHA=abc1234; echo "build 2 ID: $(cat .next/BUILD_ID)"

echo; echo "## deploymentId from DEPLOYMENT_ID"
build cfg-ids.ts DEPLOYMENT_ID=dpl-2026-12-16
echo "BUILD_ID: $(cat .next/BUILD_ID)"
up 3521 server-dpl.log
html=$(curl -s --max-time 20 http://localhost:3521/catalog)
echo "?dpl= occurrences in /catalog HTML: $(echo "$html" | grep -o '?dpl=dpl-2026-12-16' | wc -l)"
echo "data-dpl-id: $(echo "$html" | grep -o 'data-dpl-id="[^"]*"' | head -1)"
nav() { # nav <label> [extra curl args]: a navigation request (RSC: 1) for /catalog
  local label=$1; shift
  echo "$label"
  curl -s -D - -o /dev/null --max-time 20 -H 'RSC: 1' "$@" | tr -d '\r' \
    | grep -i '^HTTP\|^location\|^x-nextjs-deployment-id' | sed 's/^/  /'
}
nav "RSC, x-deployment-id: old-one, no _rsc" -H 'x-deployment-id: old-one' http://localhost:3521/catalog
nav "RSC, x-deployment-id: dpl-2026-12-16, no _rsc" -H 'x-deployment-id: dpl-2026-12-16' http://localhost:3521/catalog
nav "RSC, x-deployment-id: old-one, ?_rsc" -H 'x-deployment-id: old-one' 'http://localhost:3521/catalog?_rsc'
nav "RSC, x-deployment-id: dpl-2026-12-16, ?_rsc" -H 'x-deployment-id: dpl-2026-12-16' 'http://localhost:3521/catalog?_rsc'
echo "plain HTML request, x-deployment-id: old-one"
curl -s -D - -o /dev/null --max-time 20 -H 'x-deployment-id: old-one' http://localhost:3521/catalog \
  | tr -d '\r' | grep -i '^HTTP\|^x-nextjs-deployment-id' | sed 's/^/  /'
stop_all

echo; echo "## nginx in front of the 5-tick stream, Next.js with its default compress"
build ""; up 3513 server.log
docker run -d --name acme-nginx-311 --network=host \
  -v "$here/nginx-ticks.conf:/etc/nginx/nginx.conf:ro" nginx:stable-alpine >/dev/null
wait_for http://127.0.0.1:3516/api/health 30
echo "nginx: $(docker exec acme-nginx-311 nginx -v 2>&1)"
echo "X-Accel-Buffering sent by Next.js: $(curl -s -D - -o /dev/null --max-time 20 \
  http://localhost:3513/api/ticks | tr -d '\r' | grep -ci '^x-accel-buffering')"
t() { echo "$1: $(node "$here/ticks-client.mts" "http://127.0.0.1:$2/api/ticks" ${3:-})"; }
page() { curl -s -o /dev/null --max-time 20 -w "$1: first byte %{time_starttransfer} s\n" "$2"; }
t "direct (gzip)" 3513 --gzip
t "nginx default (gzip)" 3516 --gzip
t "nginx proxy_buffering off (gzip)" 3517 --gzip
t "nginx gzip on (gzip)" 3518 --gzip
echo "streamed page /catalog/tea-01 (about 24 KB)"
page "  direct" http://127.0.0.1:3513/catalog/tea-01
page "  nginx default" http://127.0.0.1:3516/catalog/tea-01
stop_all

echo; echo "## the same nginx, Next.js with compress: false"
build cfg-nogz.ts; up 3513 server.log
t "direct (plain)" 3513
t "nginx default (plain)" 3516
t "nginx proxy_buffering off (plain)" 3517
t "nginx gzip on (plain)" 3518
t "nginx gzip on (gzip)" 3518 --gzip
t "nginx gzip on, add_header (gzip)" 3520 --gzip
stop_all

echo; echo "## compress: false and Next.js sends X-Accel-Buffering: no for /api/ticks"
build cfg-hdr.ts; up 3514 server-hdr.log
echo "X-Accel-Buffering sent by Next.js: $(curl -s -D - -o /dev/null --max-time 20 \
  http://localhost:3514/api/ticks | tr -d '\r' | grep -i '^x-accel-buffering')"
t "direct (plain)" 3514
t "nginx gzip on (gzip)" 3519 --gzip
