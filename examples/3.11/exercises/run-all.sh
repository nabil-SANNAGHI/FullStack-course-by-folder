#!/usr/bin/env bash
# file: examples/3.11/exercises/run-all.sh
# Usage (repository root): DOCKER_HOST=... bash examples/3.11/exercises/run-all.sh
# Section 3.11.13: the output pasted in the book
# (saved: examples/3.11/exercises-output.txt).
# Runs the six exercises against the deploy-app fixture, each starter and then its
# solution. Needs a Docker daemon for ex-ignore (in the sandbox of this book: dockerd
# --data-root /tmp/dk311/data --exec-root /tmp/dk311/exec -H unix:///tmp/dk311/d.sock,
# then export DOCKER_HOST=unix:///tmp/dk311/d.sock). Ports 3532, 3533 and 3534. Files
# are copied in and restored or removed on exit; only servers this script started are
# stopped (by process group); every wait is bounded; acme-orders is never touched.
set -u
root="$(cd "$(dirname "$0")/../../.." && pwd)"
cd "$root" || exit 1
source examples/3.11/probe-lib.sh
T="$root/examples/3.11/exercises"
S="$root/examples/3.11/solutions"
APP="$root/examples/3.11/deploy-app"
V=variants
cd "$APP" || exit 1
need_install
need_docker
for p in 3532 3533 3534; do free_port "$p"; done
orig=$(mktemp -d)
cp next.config.ts .dockerignore "$orig/"
SERVER_PGID=
clean_files() {
  stop_next
  rm -rf app/ex-env app/api/terms data app/leak src/shop/paymentKey.ts app/api/stamp \
    ex-cache-handler.cjs .env.local server.log .next
  cp "$orig/next.config.ts" next.config.ts
  cp "$orig/.dockerignore" .dockerignore
}
cleanup() {
  clean_files
  docker rmi -f acme-ex-ctx acme-node-ca >/dev/null 2>&1
  rm -rf "$orig"
}
trap cleanup EXIT
show() { echo "\$ ${1//"$root"\//}"; eval "$1"; }
fresh() { stop_next; rm -rf .next; build_quiet; }
count='grep -E "^ℹ (tests|pass|fail)"'

dv=$(docker version --format '{{.Server.Version}}')
echo "machine: $(nproc) cores, Node.js $(node -v), Docker $dv"
echo "date: $(date -u +%Y-%m-%d)"

echo "=== 1. ex-env: build with GREETING=build-a, run with GREETING=run-b"
mkdir -p app/ex-env
for which in starter solution; do
  if [ $which = starter ]; then src="$T"; else src="$S"; fi
  echo "--- $which"
  cp "$src/ex-env/page.tsx" app/ex-env/page.tsx
  stop_next; rm -rf .next
  GREETING=build-a build_quiet
  GREETING=run-b start_next 3532
  show "node $T/ex-env/check-env.mjs http://localhost:3532 run-b"
  stop_next
done
rm -rf app/ex-env

echo "=== 2. ex-trace: which data files does the standalone folder hold"
cp "$V/standalone/next.config.ts" next.config.ts
cp -r "$V/data" data
mkdir -p app/api/terms
for which in starter solution; do
  if [ $which = starter ]; then src="$T"; else src="$S"; fi
  echo "--- $which"
  cp "$src/ex-trace/route.ts" app/api/terms/route.ts
  fresh
  show "node $T/ex-trace/check-trace.mjs .next/standalone"
done
cp "$orig/next.config.ts" next.config.ts
rm -rf app/api/terms data .next

echo "=== 3. ex-headers: Permissions-Policy through headers()"
show "node --test $T/ex-headers/ex-headers.test.mts 2>&1 | $count"
show "SOLUTION=1 node --test $T/ex-headers/ex-headers.test.mts 2>&1 | $count"
cp "$S/ex-headers/next.config.ts" next.config.ts
fresh
start_next 3533
show "curl -sI localhost:3533/catalog | tr -d '\\r' | grep -i -E '^(permissions|x-frame)'"
stop_next
cp "$orig/next.config.ts" next.config.ts
rm -rf .next

echo "=== 4. ex-secret: a Client Component imports a module with the key"
mkdir -p app/leak src/shop
cp "$V/secrets/guard/app/leak/"*.tsx app/leak/
for which in starter solution; do
  if [ $which = starter ]; then src="$T"; else src="$S"; fi
  echo "--- $which"
  cp "$src/ex-secret/paymentKey.ts" src/shop/paymentKey.ts
  rm -rf .next
  show "node $T/ex-secret/check-secret.mjs"
done
rm -rf app/leak src/shop/paymentKey.ts .next

echo "=== 5. ex-cache: a handler whose get returns undefined"
mkdir -p app/api/stamp
cp "$V/cache/stamp/route.ts" app/api/stamp/route.ts
cp "$T/ex-cache/next.config.ts" next.config.ts
for which in starter solution; do
  if [ $which = starter ]; then src="$T"; else src="$S"; fi
  echo "--- $which"
  cp "$src/ex-cache/handler.cjs" ex-cache-handler.cjs
  fresh
  start_next 3534
  show "node $T/ex-cache/check-cache.mjs http://localhost:3534"
  stop_next
done
cp "$orig/next.config.ts" next.config.ts
rm -rf app/api/stamp ex-cache-handler.cjs .next

echo "=== 6. ex-ignore: the build context"
BASE=node:26.14.0-bookworm-slim
if [ -n "${NODE_EXTRA_CA_CERTS:-}" ] && [ -f "$NODE_EXTRA_CA_CERTS" ]; then
  ca=$(mktemp -d)
  cp "$V/ca-base/Dockerfile" "$ca/Dockerfile"
  cp "$NODE_EXTRA_CA_CERTS" "$ca/ca-bundle.crt"
  docker build -q -t acme-node-ca "$ca" >/dev/null || exit 1
  rm -rf "$ca"
  BASE=acme-node-ca
  echo "# sandbox only: base image = $BASE (node image plus the egress proxy's CA)"
fi
export BASE_IMAGE=$BASE
for which in starter solution; do
  if [ $which = starter ]; then src="$T"; else src="$S"; fi
  echo "--- $which"
  cp "$src/ex-ignore/.dockerignore" .dockerignore
  show "bash $T/ex-ignore/check-ignore.sh $APP"
done
cp "$orig/.dockerignore" .dockerignore

echo "=== 7. nothing left behind"
clean_files
show "git -C $root status --short acme-orders examples/3.11/deploy-app"
changed=$(git -C "$root" status --short acme-orders examples/3.11/deploy-app | wc -l)
echo "changed files: $changed"
