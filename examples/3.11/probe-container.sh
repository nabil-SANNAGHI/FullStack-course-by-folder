#!/usr/bin/env bash
# file: examples/3.11/probe-container.sh
# Usage (repository root): DOCKER_HOST=... bash examples/3.11/probe-container.sh
# Section 3.11.3: one-stage image, three-stage image, layer cache, build context,
# run as non-root, stop, read-only. Needs a running Docker daemon. Ports 3503, 3504.
# Only containers and images this script creates are removed, by name.
set -u
here="$(cd "$(dirname "$0")" && pwd)"
source "$here/probe-lib.sh"
cd "$here/deploy-app" || exit 1
orig=$(mktemp -d)
cp next.config.ts proxy.ts "$orig/"
tmp=$(mktemp -d)
cleanup() {
  docker rm -f acme-c1 acme-c2 >/dev/null 2>&1
  docker rmi -f acme-single acme-web acme-ctx acme-node-ca >/dev/null 2>&1
  cp "$orig/next.config.ts" next.config.ts
  cp "$orig/proxy.ts" proxy.ts
  [ -f "$orig/.dockerignore" ] && cp "$orig/.dockerignore" .dockerignore
  rm -f .env.local
  rm -rf "$orig" "$tmp"
}
trap cleanup EXIT
need_docker
free_port 3503
free_port 3504
show() { echo "\$ $1"; eval "$1"; }
# secs <start>: elapsed whole-second-and-tenth since the epoch value given.
secs() { awk -v a="$1" -v b="$(date +%s.%N)" 'BEGIN { printf "%.1f", b - a }'; }
get() {
  echo "\$ curl -s -o /dev/null -w '%{http_code} %{size_download}\n' \\"
  echo "    'localhost:$1$2'"
  curl -s -o /dev/null -w '%{http_code} %{size_download}\n' "localhost:$1$2"
}
mb() { awk -v n="$1" 'BEGIN { printf "%.0f MB", n / 1000000 }'; }
size_of() { mb "$(docker image inspect --format '{{.Size}}' "$1")"; }
# stop_timed <name>: docker stop, print seconds and the exit code.
stop_timed() {
  local t0
  t0=$(date +%s.%N)
  docker stop "$1" >/dev/null
  echo "docker stop: $(secs "$t0") s, exit code $(docker inspect --format '{{.State.ExitCode}}' "$1")"
  docker rm "$1" >/dev/null
}
run_c() { # run_c <name> <port> <image> [docker run options...]
  local name=$1 port=$2 image=$3
  shift 3
  docker run -d --name "$name" -p "127.0.0.1:$port:3000" "$@" "$image" >/dev/null
  wait_for "http://127.0.0.1:$port/api/health"
}

BASE=node:26.14.0-bookworm-slim
echo "machine: $(nproc) cores, Docker $(docker version --format '{{.Server.Version}}'), \
image Node.js $(docker run --rm $BASE node -v)"
echo "date: $(date -u +%Y-%m-%d)"
if [ -n "${NODE_EXTRA_CA_CERTS:-}" ] && [ -f "$NODE_EXTRA_CA_CERTS" ]; then
  cp variants/ca-base/Dockerfile "$tmp/Dockerfile"
  cp "$NODE_EXTRA_CA_CERTS" "$tmp/ca-bundle.crt"
  docker build -q -t acme-node-ca "$tmp" >/dev/null
  BASE=acme-node-ca
  echo "# sandbox only: base image = $BASE (node image plus the egress proxy's CA)"
fi
BUILD="docker build --network host --build-arg BASE_IMAGE=$BASE"

echo
echo "## One stage"
echo "\$ cat variants/single-stage/Dockerfile | grep -v '^#'"
grep -v '^#' variants/single-stage/Dockerfile
t0=$(date +%s.%N)
timeout 600 $BUILD -q -t acme-single -f variants/single-stage/Dockerfile . >/dev/null || exit 1
echo "build: $(secs "$t0") s"
echo "image size: $(size_of acme-single)"
run_c acme-c1 3503 acme-single
get 3503 /api/health
echo "memory: $(docker stats --no-stream --format '{{.MemUsage}}' acme-c1)"
stop_timed acme-c1

echo
echo "## Three stages"
echo '$ cp variants/standalone/next.config.ts next.config.ts'
cp variants/standalone/next.config.ts next.config.ts
t0=$(date +%s.%N)
timeout 600 $BUILD -q --no-cache -t acme-web . >/dev/null || exit 1
echo "cold build (--no-cache): $(secs "$t0") s"
echo "image size: $(size_of acme-web)"
echo '$ docker history --format "{{.Size}}  {{.CreatedBy}}" acme-web | head -n 8'
docker history --format '{{.Size}}  {{.CreatedBy}}' acme-web | head -n 8 | cut -c1-84
run_c acme-c1 3503 acme-web
get 3503 /api/health
get 3503 /catalog
get 3503 /catalog/tea-01
get 3503 '/_next/image?url=%2Fproducts%2Ftea-01.jpg&w=640&q=75'
show "docker exec acme-c1 id"
show "docker exec acme-c1 ps 2>&1 | head -n 1 | cut -c1-88"
echo "memory: $(docker stats --no-stream --format '{{.MemUsage}}' acme-c1)"
stop_timed acme-c1

echo
echo "## Layer cache: change one source line, rebuild"
echo '$ echo "// edited" >> proxy.ts'
echo "// edited" >>proxy.ts
t0=$(date +%s.%N)
timeout 600 $BUILD --progress=plain -t acme-web . >"$tmp/warm.log" 2>&1 || exit 1
echo "warm rebuild: $(secs "$t0") s"
awk '
  /^#[0-9]+ \[(deps|build|runner) [0-9]+\/[0-9]+\] FROM / { next }
  /^#[0-9]+ \[(deps|build|runner) [0-9]+\/[0-9]+\]/ {
    n = substr($1, 2); $1 = ""; name[n] = $0
  }
  /^#[0-9]+ CACHED/ { hit[substr($1, 2)] = 1 }
  END {
    for (n in name) {
      match(name[n], /\[[a-z]+ [0-9]+\//)
      split(substr(name[n], RSTART + 1, RLENGTH - 2), a, " ")
      rank = (a[1] == "deps" ? 1 : a[1] == "build" ? 2 : 3) * 100 + a[2]
      printf "%03d %s %s\n", rank, (n in hit) ? "CACHED" : "ran   ", name[n]
    }
  }' "$tmp/warm.log" | sort | cut -c5-76
cp "$orig/proxy.ts" proxy.ts

echo
echo "## Floating tag"
show "docker run --rm node:26-bookworm-slim node -v"

echo
echo "## Build context and .dockerignore"
cp .dockerignore "$orig/.dockerignore"
echo "KEY=s3cret" >.env.local
ctx() {
  timeout 600 docker build --network host --progress=plain \
    --build-arg BASE_IMAGE="$BASE" -t acme-ctx -f variants/context/Dockerfile . 2>&1 |
    grep -E 'transferring context: [0-9.]+ ?[kMG]?B' | tail -n 1 | sed -E 's/^#[0-9]+ //; s/ [0-9.]+s done//'
}
echo '$ mv .dockerignore .dockerignore.off'
mv .dockerignore "$tmp/.dockerignore.off"
echo "without: $(ctx)"
show "docker run --rm acme-ctx cat /ctx/.env.local"
echo '$ mv .dockerignore.off .dockerignore'
cp "$orig/.dockerignore" .dockerignore
echo "with:    $(ctx)"
show "docker run --rm acme-ctx cat /ctx/.env.local 2>&1"
rm -f .env.local

echo
echo "## Clinic: HOSTNAME"
docker run -d --name acme-c1 -p 127.0.0.1:3504:3000 -e HOSTNAME=localhost acme-web >/dev/null
for _ in $(seq 1 60); do
  docker logs acme-c1 2>&1 | grep -q Ready && break
  sleep 0.5
done
echo "(HOSTNAME=localhost) from the host:"
curl -s -o /dev/null --max-time 3 -w '%{http_code}\n' localhost:3504/api/health
echo "(HOSTNAME=localhost) inside the container:"
docker exec acme-c1 node -e \
  'fetch("http://127.0.0.1:3000/api/health").then((r) => console.log(r.status))'
docker rm -f acme-c1 >/dev/null

echo
echo "## Clinic: read-only filesystem"
RO="--read-only --cap-drop ALL --security-opt no-new-privileges"
run_c acme-c1 3504 acme-web $RO
get 3504 /catalog
get 3504 '/_next/image?url=%2Fproducts%2Ftea-01.jpg&w=640&q=75'
echo '$ docker logs acme-c1 2>&1 | grep -c -E "ENOENT|Failed|unhandled"'
docker logs acme-c1 2>&1 | grep -c -E 'ENOENT|Failed|unhandled'
docker logs acme-c1 2>&1 | grep -E 'ENOENT|Failed' | cut -c1-88 | sort -u
docker rm -f acme-c1 >/dev/null
T="uid=1000,gid=1000"
echo "(with --tmpfs on .next/cache and .next/server/route-cache)"
run_c acme-c1 3504 acme-web $RO --tmpfs "/app/.next/cache:$T" \
  --tmpfs "/app/.next/server/route-cache:$T"
get 3504 /catalog
get 3504 '/_next/image?url=%2Fproducts%2Ftea-01.jpg&w=640&q=75'
echo '$ docker logs acme-c1 2>&1 | grep -c -E "ENOENT|Failed|unhandled"'
docker logs acme-c1 2>&1 | grep -c -E 'ENOENT|Failed|unhandled'
show "docker exec acme-c1 touch /app/x 2>&1"
docker rm -f acme-c1 >/dev/null

echo
echo "## Health check"
docker run -d --name acme-c2 -p 127.0.0.1:3504:3000 \
  --health-cmd 'node -e "fetch(\"http://127.0.0.1:3000/api/health\").then(r=>process.exit(r.ok?0:1))"' \
  --health-interval 2s --health-start-period 1s acme-web >/dev/null
wait_for http://127.0.0.1:3504/api/health
for _ in 1 2 3 4 5 6 7 8 9 10; do
  s=$(docker inspect --format '{{.State.Health.Status}}' acme-c2)
  [ "$s" = healthy ] && break
  sleep 1
done
echo "health: $s"
docker rm -f acme-c2 >/dev/null

if [ "$BASE" != node:26.14.0-bookworm-slim ]; then
  echo
  echo "## Sandbox only: the same build with the plain node image"
  echo '$ docker build --target deps .   # no BASE_IMAGE argument'
  timeout 300 docker build --network host --no-cache --progress=plain --target deps . 2>&1 |
    grep -E 'SELF_SIGNED|ERROR: failed' | sed -E 's/^(#[0-9]+ )?[0-9.]+ //' | cut -c1-88 | sort -u
fi
