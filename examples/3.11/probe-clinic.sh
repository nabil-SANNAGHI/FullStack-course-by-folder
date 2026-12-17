#!/usr/bin/env bash
# file: examples/3.11/probe-clinic.sh
# Usage (repository root): DOCKER_HOST=... bash examples/3.11/probe-clinic.sh
# Section 3.11.12: four cases of a container that is up and answers nothing (or less
# than it should). 1: HOSTNAME=localhost; 2: --read-only without tmpfs; 3: a computed
# readFile path (build only); 4: a nonce CSP on the Cache Components app (real Chrome).
# Ports 3529 (next start), 3530, 3531 (containers). Everything it swaps is restored,
# the containers and images it creates are removed by name, servers are stopped by
# process group id.
set -u
here="$(cd "$(dirname "$0")" && pwd)"
source "$here/probe-lib.sh"
export PLAYWRIGHT_DIR="${PLAYWRIGHT_DIR:-/opt/node-tools/node_modules/playwright}"
cd "$here/deploy-app" || exit 1
V=variants
orig=$(mktemp -d)
cp next.config.ts proxy.ts "$orig/"
tmp=$(mktemp -d)
SERVER_PGID=
cleanup() {
  stop_next
  docker rm -f acme-clinic-c1 >/dev/null 2>&1
  docker rmi -f acme-clinic-web acme-node-ca >/dev/null 2>&1
  cp "$orig/next.config.ts" next.config.ts
  cp "$orig/proxy.ts" proxy.ts
  rm -rf app/api/terms data .next server.log .env.local "$orig" "$tmp"
}
trap cleanup EXIT
need_docker
need_install
for p in 3529 3530 3531; do free_port "$p"; done
show() { echo "\$ $1"; eval "$1"; }
code() { curl -s -o /dev/null --max-time 3 -w '%{http_code}\n' "$1"; }
inside() {
  docker exec acme-clinic-c1 node -e \
    'fetch("http://127.0.0.1:3000/api/health").then((r) => console.log(r.status))'
}
# run_c <port> [docker run options...]: start the container, wait (bounded) for Ready.
run_c() {
  local port=$1
  shift
  docker run -d --name acme-clinic-c1 -p "127.0.0.1:$port:3000" "$@" \
    acme-clinic-web >/dev/null
  for _ in $(seq 1 60); do
    docker logs acme-clinic-c1 2>&1 | grep -q Ready && return 0
    sleep 0.5
  done
  echo "container did not print Ready" >&2
  exit 1
}
URL='http://127.0.0.1:3000/api/health'
HEALTH="node -e 'fetch(\"$URL\").then((r)=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))'"
# wait_health: bounded wait until the health status leaves "starting".
wait_health() {
  for _ in $(seq 1 40); do
    s=$(docker inspect --format '{{.State.Health.Status}}' acme-clinic-c1)
    [ "$s" != starting ] && return 0
    sleep 0.5
  done
}

echo "machine: $(nproc) cores, Node.js $(node -v)," \
  "Docker $(docker version --format '{{.Server.Version}}')"
echo "date: $(date -u +%Y-%m-%d)"

BASE=node:26.14.0-bookworm-slim
if [ -n "${NODE_EXTRA_CA_CERTS:-}" ] && [ -f "$NODE_EXTRA_CA_CERTS" ]; then
  mkdir "$tmp/ca"
  cp "$V/ca-base/Dockerfile" "$tmp/ca/Dockerfile"
  cp "$NODE_EXTRA_CA_CERTS" "$tmp/ca/ca-bundle.crt"
  docker build -q -t acme-node-ca "$tmp/ca" >/dev/null || exit 1
  BASE=acme-node-ca
  echo "# sandbox only: base image = $BASE (node image plus the egress proxy's CA)"
fi
cp $V/standalone/next.config.ts next.config.ts
timeout 600 docker build --network host --build-arg BASE_IMAGE="$BASE" -q \
  -t acme-clinic-web . >/dev/null || exit 1
cp "$orig/next.config.ts" next.config.ts

echo
echo "## Case 1: HOSTNAME=localhost"
run_c 3530 -e HOSTNAME=localhost --health-cmd "$HEALTH" --health-interval 1s
wait_health
bash "$here/clinic/debug.sh" acme-clinic-c1 3530 2>&1 |
  sed -E 's/Ready in [0-9]+ms/Ready in <ms>/; s/took [0-9.]+ms/took <ms>/'
echo "(host, status only)"
code http://127.0.0.1:3530/api/health
docker rm -f acme-clinic-c1 >/dev/null
echo "(fix: no HOSTNAME override, the image sets 0.0.0.0)"
run_c 3530 --health-cmd "$HEALTH" --health-interval 1s
wait_health
echo "host:"
code http://127.0.0.1:3530/api/health
echo "inside:"
inside
echo "health: $(docker inspect --format '{{.State.Health.Status}}' acme-clinic-c1)"
docker rm -f acme-clinic-c1 >/dev/null

echo
echo "## Case 2: --read-only without tmpfs"
RO="--read-only --cap-drop ALL --security-opt no-new-privileges"
IMG='/_next/image?url=%2Fproducts%2Ftea-01.jpg&w=640&q=75'
logs() {
  echo '$ docker logs acme-clinic-c1 2>&1 | grep -c -E "ENOENT|Failed|unhandled"'
  docker logs acme-clinic-c1 2>&1 | grep -c -E 'ENOENT|Failed|unhandled'
}
run_c 3531 $RO
echo "catalog: $(code http://127.0.0.1:3531/catalog)"
echo "image:   $(code "http://127.0.0.1:3531$IMG")"
logs
docker logs acme-clinic-c1 2>&1 | grep -E 'ENOENT|Failed' | cut -c1-88 |
  sed -E 's/(Failed to write image to cache) [A-Za-z0-9_-]+/\1 <key>/' |
  sort -u
docker rm -f acme-clinic-c1 >/dev/null
T="uid=1000,gid=1000"
echo "(fix: two --tmpfs mounts)"
run_c 3531 $RO --tmpfs "/app/.next/cache:$T" --tmpfs "/app/.next/server/route-cache:$T"
echo "catalog: $(code http://127.0.0.1:3531/catalog)"
echo "image:   $(code "http://127.0.0.1:3531$IMG")"
logs
docker rm -f acme-clinic-c1 >/dev/null

echo
echo "## Case 3: a computed readFile path"
cp $V/standalone/next.config.ts next.config.ts
cp -r $V/data data
mkdir -p app/api/terms
build_case3() {
  rm -rf .next
  local out="$tmp/b.log"
  if ! timeout 600 npm run build >"$out" 2>&1; then
    echo "build failed"
    tail -20 "$out"
    exit 1
  fi
  sed 's/\x1b\[[0-9;]*m//g' "$out" | sed -n '/Turbopack build encountered/,/^$/p' |
    sed '/^$/d'
  node trace-reader.mjs .next/server/app/api/terms/route.js.nft.json .next/standalone
}
cp "$here/clinic/computed-route.ts" app/api/terms/route.ts
echo "\$ npm run build   (computed-route.ts)"
build_case3
cp "$here/clinic/literal-route.ts" app/api/terms/route.ts
echo "\$ diff -u computed-route.ts literal-route.ts   (code lines only)"
diff -u "$here/clinic/computed-route.ts" "$here/clinic/literal-route.ts" |
  grep -E '^[+-] '

echo "\$ npm run build   (literal-route.ts)"
build_case3
rm -rf app/api/terms data .next
cp "$orig/next.config.ts" next.config.ts

echo
echo "## Case 4: a nonce CSP on the Cache Components app"
need_chrome() { [ -x /usr/bin/google-chrome ] || { echo "no Chrome" >&2; exit 1; }; }
need_chrome
rm -rf .next
cp $V/csp/ns/proxy.ts proxy.ts
cp proxy.ts "$tmp/proxy.nonce.ts"
echo '$ diff -u proxy.ts proxy.nonce.ts   (code lines only)'
diff -u "$orig/proxy.ts" proxy.ts | grep -E '^[+-] ' | cut -c1-84
build_table | grep -E "/catalog( |\$)"
start_next 3529
echo "\$ node csp.mjs http://localhost:3529 /catalog"
node "$here/csp.mjs" http://localhost:3529 /catalog | grep -v '^  first'
stop_next
rm -rf .next server.log
cp "$orig/proxy.ts" proxy.ts
cp $V/csp/in/next.config.ts next.config.ts
echo '$ diff -u proxy.nonce.ts proxy.ts   (the fix, part 1: Proxy goes back)'
diff -u "$tmp/proxy.nonce.ts" proxy.ts | grep -E '^[+-] ' | cut -c1-84
echo '$ diff -u next.config.ts next.config.fixed.ts   (part 2, grep script-src/headers)'
diff -u "$orig/next.config.ts" next.config.ts | grep -E '^[+-] .*(script-src|headers)' |
  cut -c1-84
build_table | grep -E "/catalog( |\$)"
start_next 3529
echo "\$ node csp.mjs http://localhost:3529 /catalog"
node "$here/csp.mjs" http://localhost:3529 /catalog | grep -v '^  first'
stop_next
