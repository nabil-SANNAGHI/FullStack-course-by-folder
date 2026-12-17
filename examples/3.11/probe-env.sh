#!/usr/bin/env bash
# file: examples/3.11/probe-env.sh
# Usage (repository root): DOCKER_HOST=... bash examples/3.11/probe-env.sh
# Section 3.11.4: values frozen at build, read per request, NEXT_PUBLIC_ inlining,
# a .env.local file, and a build ARG against a BuildKit secret (needs Docker for the
# last part). Ports 3505 and 3506. Variant files are added and removed again on exit.
set -u
here="$(cd "$(dirname "$0")" && pwd)"
source "$here/probe-lib.sh"
cd "$here/deploy-app" || exit 1
orig=$(mktemp -d)
cp next.config.ts "$orig/next.config.ts"
tmp=$(mktemp -d)
restore() {
  stop_next
  docker rmi -f acme-arg acme-sec >/dev/null 2>&1
  cp "$orig/next.config.ts" next.config.ts
  rm -rf app/env-probe app/api/dotenv .env.local server.log .next "$orig" "$tmp"
}
trap restore EXIT
need_docker
free_port 3505
free_port 3506
# start_node <dir> <port> [VAR=value...]: run `node server.js` there, own process group.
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
# lines <port>: the three lines of /env-probe, comment markers removed.
lines() {
  curl -s "localhost:$1/env-probe" | sed 's/<!-- -->//g' |
    grep -o '<p>[a-z]*: [^<]*' | sed 's/<p>//' | grep -v waiting
}

echo "machine: $(nproc) cores, Node.js $(node -v)"
echo "date: $(date -u +%Y-%m-%d)"
cp -r variants/env/app/. app/
cp variants/env/next.config.ts next.config.ts
printf 'DOTENV_VALUE=fake-dotenv-value\n' >.env.local
rm -rf .next
echo '$ GREETING=build-a NEXT_PUBLIC_LABEL=label-a npm run build'
need_install
if ! GREETING=build-a NEXT_PUBLIC_LABEL=label-a timeout 600 npm run build \
  >"$tmp/build.txt" 2>&1; then
  tail -30 "$tmp/build.txt" >&2
  exit 1
fi
sed 's/\x1b\[[0-9;]*m//g' "$tmp/build.txt" | grep -E 'Environments|env-probe|api/dotenv'
RUN="$tmp/run"
mkdir -p "$RUN"
cp -r .next/standalone/. "$RUN"
cp -r public "$RUN/"
cp -r .next/static "$RUN/.next/"

echo '$ cd "$RUN" && GREETING=run-b node server.js'
start_node "$RUN" 3505 GREETING=run-b
lines 3505
stop_next
echo '$ cd "$RUN" && GREETING=run-c node server.js'
start_node "$RUN" 3505 GREETING=run-c
lines 3505
stop_next
echo '$ grep -l label-a .next/static/chunks/*.js | wc -l'
grep -l label-a .next/static/chunks/*.js | wc -l
echo '$ grep -c build-a .next/server/app/env-probe.html'
grep -c build-a .next/server/app/env-probe.html
echo '$ grep -c run-b .next/server/app/env-probe.html'
grep -c run-b .next/server/app/env-probe.html

echo
echo "## A .env.local file"
echo '$ ls -A .next/standalone | grep env'
ls -A .next/standalone | grep env || echo "(nothing)"
echo '$ node server.js   # no .env.local beside it'
start_node "$RUN" 3505
curl -s localhost:3505/api/dotenv
echo
stop_next
echo '$ cp .env.local "$RUN" && node server.js'
cp .env.local "$RUN/"
start_node "$RUN" 3505
curl -s localhost:3505/api/dotenv
echo
stop_next
echo '$ DOTENV_VALUE=from-process node server.js   # with the file beside it'
start_node "$RUN" 3505 DOTENV_VALUE=from-process
curl -s localhost:3505/api/dotenv
echo
stop_next

echo
echo "## Build ARG against build secret"
printf 'tok_fake1' >"$tmp/tok.txt"
mkdir "$tmp/ctx"
echo '$ docker build -f variants/args/Dockerfile -t acme-arg .'
docker build --no-cache -f variants/args/Dockerfile -t acme-arg "$tmp/ctx" \
  >"$tmp/arg.txt" 2>&1 || { tail "$tmp/arg.txt" >&2; exit 1; }
echo '$ docker history --no-trunc acme-arg | grep -c tok_fake1'
docker history --no-trunc acme-arg | grep -c tok_fake1
echo "\$ docker history --no-trunc --format '{{.CreatedBy}}' acme-arg | grep tok_fake1"
docker history --no-trunc --format '{{.CreatedBy}}' acme-arg | grep tok_fake1 |
  sed 's/#(nop) *//' | cut -c1-80
echo '$ docker build --secret id=npm_token,src=tok.txt -f variants/secret/Dockerfile ...'
docker build --no-cache --secret id=npm_token,src="$tmp/tok.txt" \
  -f variants/secret/Dockerfile -t acme-sec "$tmp/ctx" \
  >"$tmp/sec.txt" 2>&1 || { tail "$tmp/sec.txt" >&2; exit 1; }
echo '$ docker history --no-trunc acme-sec | grep -c tok_fake1'
docker history --no-trunc acme-sec | grep -c tok_fake1
echo '$ docker run --rm acme-sec ls /run/secrets'
docker run --rm acme-sec ls /run/secrets 2>&1
