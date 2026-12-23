#!/usr/bin/env bash
# file: examples/4.11/lab-b-demo.sh
# Lab B's demo (Section 4.11.12). Part 1: bin/serve-prod.mts on this machine, as one
# process (3689, the diagnostics endpoint on 3690) and as a cluster (3692); an invalid
# configuration. Part 2: the image of server/Dockerfile, built from a scratch copy of
# the context, run with `--init --memory 256m` on 3691, a slow upload, `docker stop`;
# then today's serve.mts in the same image. Docker is the client 29.9.3 against a private
# daemon started here if none answers (stopped by the pid in its own pidfile). Every
# process is started with `&` and ended by its pid; temporary folders, containers and
# images are removed on every exit (base images are kept). stdout: the output; stderr:
# the times (samples). Run from the repository root, twice:
#   bash examples/4.11/lab-b-demo.sh > examples/4.11/lab-b-demo-output.txt \
#     2> examples/4.11/lab-b-demo-samples.txt
cd "$(dirname "$0")/../.." || exit 1
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
root=$PWD
TOKEN=tok_fake1_abcdefghijklmnop
code() { curl -s -o /dev/null -m 3 -w '%{http_code}' "$@"; }
for p in 3689 3690 3691 3692; do
  [ "$(code http://127.0.0.1:$p/livez)" = 000 ] || { echo "port $p is in use"; exit 1; }
done
tmp=$(mktemp -d)
pid=""
home=/tmp/dk311
started=no
stop_daemon() {
  [ "$started" = yes ] || return 0
  local dpid
  dpid=$(cat "$home/d.pid" 2>/dev/null)
  [ -n "$dpid" ] && kill -TERM "$dpid" 2>/dev/null
  for _ in $(seq 1 40); do
    [ -n "$dpid" ] && kill -0 "$dpid" 2>/dev/null || break
    sleep 0.5
  done
  rm -f "$home/d.pid" "$home/d.sock"
  started=no
}
cleanup() {
  [ -n "$pid" ] && kill -0 "$pid" 2>/dev/null && kill -KILL "$pid"
  if docker info >/dev/null 2>&1; then
    docker rm -f lab411b lab411b-old >/dev/null 2>&1
    docker rmi -f acme-orders-server acme-orders-noignore acme-base-check \
      acme-node-ca >/dev/null 2>&1
  fi
  stop_daemon
  rm -rf "$tmp"
}
trap cleanup EXIT
# A stable, short line: without the time, level, pid, reason, elapsed ms and settings.
norm() {
  sed -E 's/^\{"time":"[^"]*","level":"[a-z]+",/{/; s/"pid":[0-9]+,//; s/"ms":[0-9]+/"ms":<ms>/;
    s/"reason":"SIGTERM",//; s/,"config":\{[^}]*\}//'
}
# serve LOGFILE VAR=value...: serve-prod.mts in the background, pid in $pid.
serve() {
  local log=$1; shift
  env PATH="$PATH" API_TOKEN=$TOKEN READINESS_GRACE_MS=300 SHUTDOWN_TIMEOUT_MS=5000 \
    "$@" node server/bin/serve-prod.mts > "$log" 2>&1 &
  pid=$!
}
wait_for() { # URL
  for _ in $(seq 1 100); do [ "$(code "$1")" = 200 ] && return 0; sleep 0.1; done
  return 1
}
wait_exit() { # waits (bounded) for $pid to end; sets $status
  for _ in $(seq 1 100); do kill -0 "$pid" 2>/dev/null || break; sleep 0.1; done
  kill -0 "$pid" 2>/dev/null && { echo "still running"; kill -KILL "$pid"; }
  wait "$pid"; status=$?
}

cd acme-orders || exit 1
echo '$ bash examples/4.11/lab-b-demo.sh'
echo "## One process, with the diagnostics endpoint"
echo '$ node server/bin/serve-prod.mts   # PORT=3689 DIAG_ENABLED=true DIAG_PORT=3690'
mkdir "$tmp/snap"
serve "$tmp/single.log" DATA_DIR="$tmp/single" PORT=3689 DIAG_ENABLED=true \
  DIAG_TOKEN=$TOKEN DIAG_PORT=3690 SNAPSHOT_DIR="$tmp/snap"
wait_for http://127.0.0.1:3689/livez || { echo "no answer on 3689"; exit 1; }
echo "before the signal: /livez $(code http://127.0.0.1:3689/livez)," \
  "/readyz $(code http://127.0.0.1:3689/readyz)," \
  "diagnostics $(code -H "authorization: Bearer $TOKEN" http://127.0.0.1:3690/debug/memory)"
kill -TERM "$pid"
wait_exit
echo "exit code: $status"
echo "after the exit: order port $(code http://127.0.0.1:3689/livez)," \
  "diagnostics port $(code http://127.0.0.1:3690/debug/memory) (000: nothing listens)"
grep -E 'shutdown|drained' "$tmp/single.log" | norm

echo "## A cluster of two workers"
echo '$ node server/bin/serve-prod.mts   # PORT=3692 WORKERS=2'
serve "$tmp/cluster.log" DATA_DIR="$tmp/cluster" PORT=3692 WORKERS=2
wait_for http://127.0.0.1:3692/readyz || { echo "no answer on 3692"; exit 1; }
sleep 0.5
wpids=$(grep '"worker started"' "$tmp/cluster.log" | grep -oE '"pid":[0-9]+' | cut -d: -f2)
echo "workers started: $(echo $wpids | wc -w), /readyz $(code http://127.0.0.1:3692/readyz)"
kill -TERM "$pid"
wait_exit
echo "exit code: $status"
alive=0
for w in $wpids; do kill -0 "$w" 2>/dev/null && alive=$((alive + 1)); done
echo "workers still alive: $alive"
grep -E 'shutdown started|workers stopped|drained' "$tmp/cluster.log" | norm | sort

echo "## An invalid configuration"
echo '$ PORT=not-a-port node server/bin/serve-prod.mts; echo "exit code $?"'
PATH="$PATH" API_TOKEN=$TOKEN PORT=not-a-port node server/bin/serve-prod.mts 2>&1
echo "exit code $?"
cd "$root" || exit 1

echo "## The image"
if ! docker info >/dev/null 2>&1; then
  export DOCKER_HOST=unix://$home/d.sock
  if ! docker info >/dev/null 2>&1; then
    nohup dockerd --data-root "$home/data" --exec-root "$home/exec" \
      -H "unix://$home/d.sock" --pidfile "$home/d.pid" >"$tmp/dockerd.log" 2>&1 &
    started=yes
    for _ in $(seq 1 60); do docker info >/dev/null 2>&1 && break; sleep 0.5; done
  fi
fi
docker info >/dev/null 2>&1 || { echo "docker: not run (no daemon)"; exit 0; }
echo "$(docker info --format 'Docker {{.ServerVersion}}, cgroup v{{.CgroupVersion}}')"
BASE=node:26.14.0-bookworm-slim
if [ -n "${NODE_EXTRA_CA_CERTS:-}" ] && [ -f "$NODE_EXTRA_CA_CERTS" ]; then
  mkdir "$tmp/ca"
  printf '%s\n' "FROM $BASE" \
    'COPY ca-bundle.crt /usr/local/share/ca-certificates/ca-bundle.crt' \
    'ENV NODE_EXTRA_CA_CERTS=/usr/local/share/ca-certificates/ca-bundle.crt' \
    > "$tmp/ca/Dockerfile"
  cp "$NODE_EXTRA_CA_CERTS" "$tmp/ca/ca-bundle.crt"
  docker build -q -t acme-node-ca "$tmp/ca" >/dev/null || exit 1
  BUILD_BASE="--build-arg BASE_IMAGE=acme-node-ca"
  echo "# sandbox only: npm ci runs on acme-node-ca (node image plus the egress proxy's CA)"
fi
echo '$ # the ARG lines of the Dockerfile alone: does tag plus digest build?'
{ sed -n '1,/^ARG BASE_IMAGE/p' acme-orders/server/Dockerfile
  echo 'FROM ${BASE_IMAGE}'; echo 'RUN node -v'; } > "$tmp/Dockerfile.args"
docker build -q -t acme-base-check -f "$tmp/Dockerfile.args" "$tmp" >/dev/null &&
  echo "built; node in it: $(docker run --rm acme-base-check node -v)"
# A scratch copy of the context (what `docker build -f server/Dockerfile .` sends).
for variant in ignore noignore; do
  ctx=$tmp/ctx-$variant
  mkdir "$ctx"
  cp acme-orders/package.json acme-orders/package-lock.json "$ctx/"
  cp -r acme-orders/src acme-orders/server "$ctx/"
  [ $variant = noignore ] && rm "$ctx/server/Dockerfile.dockerignore"
done
echo '$ cd acme-orders && docker build -f server/Dockerfile -t acme-orders-server .'
t0=$(date +%s%N)
timeout 600 docker build --network host $BUILD_BASE -q -f "$tmp/ctx-ignore/server/Dockerfile" \
  -t acme-orders-server "$tmp/ctx-ignore" >/dev/null && echo "built"
echo "build $((($(date +%s%N) - t0) / 1000000)) ms" >&2
timeout 600 docker build --network host $BUILD_BASE -q \
  -f "$tmp/ctx-noignore/server/Dockerfile" -t acme-orders-noignore \
  "$tmp/ctx-noignore" >/dev/null
echo '$ docker image inspect acme-orders-server'
docker image inspect acme-orders-server --format \
  'user {{.Config.User}}, cmd {{json .Config.Cmd}}
healthcheck, one argument a line:{{range .Config.Healthcheck.Test}}
  {{.}}{{end}}'
echo "size $(($(docker image inspect acme-orders-server --format '{{.Size}}') / 1000000)) MB"
echo '$ docker run --rm --entrypoint find IMAGE /app -name "*.test.mts" | wc -l'
echo "with Dockerfile.dockerignore:    $(docker run --rm --entrypoint find \
  acme-orders-server /app -name '*.test.mts' | wc -l)"
echo "without Dockerfile.dockerignore: $(docker run --rm --entrypoint find \
  acme-orders-noignore /app -name '*.test.mts' | wc -l)"

echo "## The container: --init --memory 256m, port 3691"
echo '$ docker run -d --init --memory 256m --memory-swap 256m -p 127.0.0.1:3691:3000 IMAGE'
docker run -d --init --memory 256m --memory-swap 256m -p 127.0.0.1:3691:3000 \
  -e API_TOKEN=$TOKEN --name lab411b acme-orders-server >/dev/null
wait_for http://127.0.0.1:3691/livez || { echo "no answer on 3691"; exit 1; }
echo "heap limit with --max-old-space-size-percentage=75: $(docker exec lab411b node \
  --max-old-space-size-percentage=75 -p \
  "Math.round(require('v8').getHeapStatistics().heap_size_limit / 2 ** 20)") MiB"
last=""
for _ in $(seq 1 40); do
  now=$(docker inspect -f '{{.State.Health.Status}}' lab411b)
  [ "$now" = "$last" ] || echo "health: $now"
  last=$now
  [ "$now" = healthy ] && break
  sleep 1
done
printf '%s' '{"ref":"PO-9","tenantId":"t1","currency":"EUR","lines":[' \
  '{"sku":"MUG","quantity":1,"unitPrice":"9.50"}]}' > "$tmp/order.json"
curl -s -m 25 -X POST -H 'content-type: application/json' --limit-rate 25 \
  --data-binary @"$tmp/order.json" -o /dev/null -w 'upload answered %{http_code}\n' \
  http://127.0.0.1:3691/orders > "$tmp/upload.txt" &
upload=$!
sleep 0.5
echo '$ docker stop -t 30 IMAGE   # a slow upload is in flight'
t0=$(date +%s%N)
docker stop -t 30 lab411b >/dev/null &
stopper=$!
ready=000
for _ in $(seq 1 60); do
  ready=$(code http://127.0.0.1:3691/readyz)
  [ "$ready" = 503 ] && break
  sleep 0.1
done
echo "during the grace step: /readyz $ready"
wait "$upload"; cat "$tmp/upload.txt"
wait "$stopper"
echo "stop with handler $((($(date +%s%N) - t0) / 1000000)) ms" >&2
echo "exit code of the container: $(docker inspect -f '{{.State.ExitCode}}' lab411b)," \
  "OOMKilled $(docker inspect -f '{{.State.OOMKilled}}' lab411b)"
docker logs lab411b 2>&1 | grep -E 'shutdown|drained' | norm
docker rm lab411b >/dev/null

echo "## Before: today's serve.mts as PID 1 (no handler), same image"
stop_case() { # LABEL [docker run options]
  local label=$1; shift
  docker run -d "$@" -p 127.0.0.1:3691:3000 -e API_TOKEN=$TOKEN --name lab411b-old \
    --memory 256m --memory-swap 256m acme-orders-server node server/bin/serve.mts >/dev/null
  for _ in $(seq 1 100); do
    docker logs lab411b-old 2>&1 | grep -q '"listening"' && break
    sleep 0.1
  done
  local t0=$(date +%s%N)
  docker stop lab411b-old >/dev/null
  echo "stop $label $((($(date +%s%N) - t0) / 1000000)) ms" >&2
  printf '%-22s exit code %s\n' "$label" \
    "$(docker inspect -f '{{.State.ExitCode}}' lab411b-old)"
  docker rm lab411b-old >/dev/null
}
echo '$ docker stop IMAGE   # the default grace period, 10 s'
stop_case "serve.mts"
stop_case "serve.mts, --init" --init
echo "containers left: $(docker ps -a -q | wc -l)"
