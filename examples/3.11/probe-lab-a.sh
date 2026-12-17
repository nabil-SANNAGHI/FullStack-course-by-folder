#!/usr/bin/env bash
# file: examples/3.11/probe-lab-a.sh
# Usage (repository root): DOCKER_HOST=... bash examples/3.11/probe-lab-a.sh
# Section 3.11.10 (Lab A) on the real acme-orders/web-next: route table before and
# after the config change, the standalone folder run by hand (port 3522), the lab image
# built and run (ports 3523, 3524), scripts/probe.sh against each, .env.local absent
# from the image, size and layers. Needs Docker. Restores next.config.ts, removes
# .env.local and .next, removes the containers and images it creates (by name).
set -u
here="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$here/../.." && pwd)"
source "$here/probe-lib.sh"
cd "$root/acme-orders/web-next" || exit 1
tmp=$(mktemp -d)
cp next.config.ts "$tmp/next.config.ts.lab"
SERVER_PGID=
cleanup() {
  stop_next
  docker rm -f acme-lab-c1 >/dev/null 2>&1
  docker rmi -f acme-lab-web acme-node-ca >/dev/null 2>&1
  cp "$tmp/next.config.ts.lab" next.config.ts
  rm -f .env.local
  rm -rf .next "$tmp"
}
trap cleanup EXIT
need_docker
need_install
for p in 3522 3523 3524; do free_port "$p"; done
show() { echo "\$ $1"; eval "$1"; }
secs() { awk -v a="$1" -v b="$(date +%s.%N)" 'BEGIN { printf "%.1f", b - a }'; }
mb() { awk -v n="$1" 'BEGIN { printf "%.0f MB", n / 1000000 }'; }
get() { # get <port> <path>
  echo "\$ curl -s -o /dev/null -w '%{http_code} %{size_download}\n' \\"
  echo "    'localhost:$1$2'"
  curl -s -o /dev/null -w '%{http_code} %{size_download}\n' "localhost:$1$2"
}
table() { sed 's/\x1b\[[0-9;]*m//g' | sed -n '/^Route (app)/,/^$/p' | sed '/^$/d'; }
build_to() { # build_to <file>: npm run build:web-next from acme-orders, table to file
  (cd .. && timeout 600 npm run build:web-next >"$tmp/build.log" 2>&1) || {
    echo "build failed" >&2; sed 's/\x1b\[[0-9;]*m//g' "$tmp/build.log" | tail -30 >&2; exit 1; }
  table <"$tmp/build.log" >"$1"
}

echo "machine: $(nproc) cores, Node.js $(node -v), Docker $(docker version --format '{{.Server.Version}}')"
echo "date: $(date -u +%Y-%m-%d)"
echo "next: $(node -p "require('next/package.json').version")"

echo
echo "## The config change"
cp "$here/deploy-app/next.config.ts" "$tmp/next.config.ts.head" # the 3.10 state
diff "$tmp/next.config.ts.head" next.config.ts
cp "$tmp/next.config.ts.head" next.config.ts
build_to "$tmp/table.before"
cp "$tmp/next.config.ts.lab" next.config.ts
build_to "$tmp/table.after"
echo '$ diff route-table.before route-table.after'
diff "$tmp/table.before" "$tmp/table.after" && echo "(no difference)"
echo "routes: $(grep -cE '^[├└┌]' "$tmp/table.after")"
echo '$ ls .next/standalone'
ls .next/standalone
echo "standalone: $(du -sk .next/standalone | cut -f1) KB, $(find .next/standalone -type f | wc -l) files"
echo '$ find .next -name ".env*" | wc -l'
find .next -name '.env*' | wc -l

echo
echo "## By hand: the three folders, node server.js"
out="$tmp/run"
mkdir -p "$out/.next"
cp -r .next/standalone/. "$out/"
cp -r .next/static "$out/.next/static"
cp -r public "$out/public"
cd "$out" || exit 1
PORT=3522 HOSTNAME=127.0.0.1 NODE_ENV=production \
  setsid node server.js >"$tmp/by-hand.log" 2>&1 &
SERVER_PGID=$!
cd - >/dev/null || exit 1
wait_for http://127.0.0.1:3522/api/health
echo '$ bash scripts/probe.sh http://localhost:3522'
bash scripts/probe.sh http://localhost:3522
echo "exit code: $?"
stop_next

echo
echo "## The image"
BASE=node:26.14.0-bookworm-slim
if [ -n "${NODE_EXTRA_CA_CERTS:-}" ] && [ -f "$NODE_EXTRA_CA_CERTS" ]; then
  mkdir "$tmp/ca"
  cp "$here/deploy-app/variants/ca-base/Dockerfile" "$tmp/ca/Dockerfile"
  cp "$NODE_EXTRA_CA_CERTS" "$tmp/ca/ca-bundle.crt"
  docker build -q -t acme-node-ca "$tmp/ca" >/dev/null || exit 1
  BASE=acme-node-ca
  echo "# sandbox only: base image = $BASE (node image plus the egress proxy's CA)"
fi
echo '$ diff <fixture Dockerfile> Dockerfile   (first line, the path comment, ignored)'
diff <(tail -n +2 "$here/deploy-app/Dockerfile") <(tail -n +2 Dockerfile) && echo "(same)"
diff <(tail -n +2 "$here/deploy-app/.dockerignore") <(tail -n +2 .dockerignore) &&
  echo "(.dockerignore same)"
echo "KEY=s3cret-lab-value" >.env.local
echo '$ docker build -t acme-lab-web .'
t0=$(date +%s.%N)
timeout 600 docker build --network host --build-arg BASE_IMAGE="$BASE" -q \
  -t acme-lab-web . >/dev/null || exit 1
echo "build: $(secs "$t0") s"
rm -f .env.local
echo "image size: $(mb "$(docker image inspect --format '{{.Size}}' acme-lab-web)")"
echo "layers: $(docker image inspect --format '{{len .RootFS.Layers}}' acme-lab-web)"
echo '$ docker history --format "{{.Size}}  {{.CreatedBy}}" acme-lab-web | head -n 8'
docker history --format '{{.Size}}  {{.CreatedBy}}' acme-lab-web | head -n 8 | cut -c1-84

docker run -d --name acme-lab-c1 -p 127.0.0.1:3523:3000 acme-lab-web >/dev/null
wait_for http://127.0.0.1:3523/api/health
chunk=$(curl -s localhost:3523/catalog | grep -o '/_next/static/chunks/[^"]*\.js' | head -n 1)
get 3523 /api/health
get 3523 /catalog
get 3523 "$chunk"
get 3523 '/_next/image?url=%2Fproducts%2Ftea-01.jpg&w=640&q=75'
echo '$ bash scripts/probe.sh http://localhost:3523'
bash scripts/probe.sh http://localhost:3523
echo "exit code: $?"
echo '$ docker exec acme-lab-c1 ls -A /app'
docker exec acme-lab-c1 ls -A /app
echo '$ docker exec acme-lab-c1 find / -name ".env*" -not -path "/proc/*" | wc -l'
docker exec acme-lab-c1 find / -name '.env*' -not -path '/proc/*' 2>/dev/null | wc -l
echo '$ docker exec acme-lab-c1 id'
docker exec acme-lab-c1 id
t0=$(date +%s.%N)
docker stop acme-lab-c1 >/dev/null
echo "docker stop: $(secs "$t0") s, exit code $(docker inspect --format '{{.State.ExitCode}}' acme-lab-c1)"
docker rm acme-lab-c1 >/dev/null

echo
echo "## Read-only root"
RO="--read-only --cap-drop ALL --security-opt no-new-privileges"
docker run -d --name acme-lab-c1 -p 127.0.0.1:3524:3000 $RO acme-lab-web >/dev/null
wait_for http://127.0.0.1:3524/api/health
get 3524 /catalog
get 3524 '/_next/image?url=%2Fproducts%2Ftea-01.jpg&w=640&q=75'
echo '$ docker logs acme-lab-c1 2>&1 | grep -c -E "ENOENT|Failed|unhandled"'
docker logs acme-lab-c1 2>&1 | grep -c -E 'ENOENT|Failed|unhandled'
docker logs acme-lab-c1 2>&1 | grep -E 'ENOENT|Failed' | cut -c1-88 | sed -E 's/Failed to write image to cache [A-Za-z0-9_-]+/Failed to write image to cache <key>/' | sort -u
docker rm -f acme-lab-c1 >/dev/null
T="uid=1000,gid=1000"
echo "(with --tmpfs on .next/cache and .next/server/route-cache)"
docker run -d --name acme-lab-c1 -p 127.0.0.1:3524:3000 $RO \
  --tmpfs "/app/.next/cache:$T" --tmpfs "/app/.next/server/route-cache:$T" \
  acme-lab-web >/dev/null
wait_for http://127.0.0.1:3524/api/health
get 3524 /catalog
get 3524 '/_next/image?url=%2Fproducts%2Ftea-01.jpg&w=640&q=75'
echo '$ docker logs acme-lab-c1 2>&1 | grep -c -E "ENOENT|Failed|unhandled"'
docker logs acme-lab-c1 2>&1 | grep -c -E 'ENOENT|Failed|unhandled'
echo '$ bash scripts/probe.sh http://localhost:3524'
bash scripts/probe.sh http://localhost:3524
echo "exit code: $?"
docker rm -f acme-lab-c1 >/dev/null
