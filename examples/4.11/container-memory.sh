#!/usr/bin/env bash
# file: examples/4.11/container-memory.sh
# Runs examples/4.11/memory-app.mts in node:26.14.0-bookworm-slim under memory limits:
# what Node.js reports, three out-of-memory kills (the V8 heap flag above and below the
# limit) and two cluster workers. If no daemon answers, starts a private dockerd (as
# probe-versions.sh does) and stops it by the pid in its own pidfile. Prints "not run"
# when no daemon starts. Run from the repository root, twice:
#   bash examples/4.11/container-memory.sh > examples/4.11/container-memory-output.txt
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
home=/tmp/dk311
image=node:26.14.0-bookworm-slim
app="$PWD/examples/4.11/memory-app.mts"
work=$(mktemp -d)
started=no
stop_daemon() {
  [ "$started" = yes ] || return 0
  local pid
  pid=$(cat "$home/d.pid" 2>/dev/null)
  [ -n "$pid" ] && kill -TERM "$pid" 2>/dev/null
  for _ in $(seq 1 40); do
    [ -n "$pid" ] && kill -0 "$pid" 2>/dev/null || break
    sleep 0.5
  done
  rm -f "$home/d.pid" "$home/d.sock"
  started=no
}
trap 'docker rm -f cm411 >/dev/null 2>&1; stop_daemon; rm -rf "$work"' EXIT
if ! docker info >/dev/null 2>&1; then
  export DOCKER_HOST=unix://$home/d.sock
  if ! docker info >/dev/null 2>&1; then
    nohup dockerd --data-root "$home/data" --exec-root "$home/exec" \
      -H "unix://$home/d.sock" --pidfile "$home/d.pid" >"$work/dockerd.log" 2>&1 &
    started=yes
    for _ in $(seq 1 60); do
      docker info >/dev/null 2>&1 && break
      sleep 0.5
    done
  fi
fi
docker info >/dev/null 2>&1 || { echo "docker: not run (no daemon)"; exit 0; }

# report LABEL [docker options] -- node arguments: one container, its report lines.
report() {
  local label=$1; shift
  local opts=()
  while [ "$1" != -- ]; do opts+=("$1"); shift; done
  shift
  echo "$label:"
  timeout 60 docker run --rm "${opts[@]}" -v "$app:/app/memory-app.mts:ro" "$image" \
    node "$@" /app/memory-app.mts "$MODE" 2>&1 | sort | sed 's/^/  /' \
    | sed '/^  constrained 1844/s/available [0-9]* MiB/available <host free> MiB/'
}
# kill LABEL [docker options] -- node arguments: run the heap grower until it dies.
kill_case() {
  local label=$1; shift
  local opts=()
  while [ "$1" != -- ]; do opts+=("$1"); shift; done
  shift
  timeout 60 docker run --name cm411 "${opts[@]}" -v "$app:/app/memory-app.mts:ro" \
    "$image" node "$@" /app/memory-app.mts heap >"$work/log" 2>&1
  local code=$?
  printf '%-23s exit %s, OOMKilled %s, V8 FATAL lines %s\n' "$label" "$code" \
    "$(docker inspect -f '{{.State.OOMKilled}}' cm411)" \
    "$(grep -c 'FATAL ERROR' "$work/log")"
  docker rm cm411 >/dev/null
}
echo '$ bash examples/4.11/container-memory.sh'
echo '$ docker run --memory M IMAGE node [flag] memory-app.mts limits'
MODE=limits
report "256m, no flag" --memory 256m -- 
report "256m, size=128" --memory 256m -- --max-old-space-size=128
report "256m, percentage=50" --memory 256m -- --max-old-space-size-percentage=50
report "256m, NODE_OPTIONS 75" --memory 256m \
  -e NODE_OPTIONS=--max-old-space-size-percentage=75 --
report "512m, no flag" --memory 512m --
report "1g, no flag" --memory 1g --
report "no limit, no flag" --
echo '$ docker run --memory 128m --memory-swap 128m IMAGE node [flag] memory-app.mts heap'
kill_case "flag 1024 (above)" --memory 128m --memory-swap 128m -- --max-old-space-size=1024
for run in 1 2 3; do
  kill_case "flag 64 (below), run $run" --memory 128m --memory-swap 128m -- \
    --max-old-space-size=64
done
echo '$ env -u NODE_OPTIONS node --max-old-space-size=64 memory-app.mts heap (host)'
for run in 1 2 3; do
  env -u NODE_OPTIONS timeout 60 node --max-old-space-size=64 "$app" heap >/dev/null 2>&1
  echo "host run $run: exit $?"
done
echo '$ docker run --memory 256m IMAGE node --max-old-space-size-percentage=75 ... cluster'
MODE=cluster
report "256m, two workers" --memory 256m -- --max-old-space-size-percentage=75
echo "containers left: $(docker ps -a -q | wc -l)"
