#!/usr/bin/env bash
# file: examples/4.11/pid1.sh
# Runs examples/4.11/pid1-app.mts as PID 1 in node:26.14.0-bookworm-slim, with and
# without `docker run --init`, and stops it with `docker stop -t 5`. If no daemon
# answers, starts a private dockerd (as probe-versions.sh does) and stops it by the pid
# in its own pidfile. stdout: the output; stderr: the stop times (samples).
# Prints "not run" when no daemon starts. Run from the repository root, twice:
#   bash examples/4.11/pid1.sh > examples/4.11/pid1-output.txt 2> .../pid1-samples.txt
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
home=/tmp/dk311
image=node:26.14.0-bookworm-slim
app="$PWD/examples/4.11/pid1-app.mts"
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
trap 'docker rm -f pid1-test >/dev/null 2>&1; stop_daemon; rm -rf "$work"' EXIT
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

# stop_case LABEL [docker run options] -- command...: run detached, stop, report.
stop_case() {
  local label=$1; shift
  local opts=()
  while [ "$1" != -- ]; do opts+=("$1"); shift; done
  shift
  docker run -d --name pid1-test "${opts[@]}" -v "$app:/app/pid1-app.mts:ro" \
    "$image" "$@" >/dev/null
  for _ in $(seq 1 40); do
    docker logs pid1-test 2>&1 | grep -q '^ready' && break
    sleep 0.25
  done
  local t0=$(date +%s%N)
  docker stop -t 5 pid1-test >/dev/null
  echo "stop $label $((($(date +%s%N) - t0) / 1000000)) ms" >&2
  printf '%-28s exit %s\n' "$label" "$(docker inspect -f '{{.State.ExitCode}}' pid1-test)"
  docker logs pid1-test 2>&1 | sed 's/^/  /'
  docker rm pid1-test >/dev/null
}
echo '$ bash examples/4.11/pid1.sh'
echo "\$ docker info --format '{{.InitBinary}}'"
docker info --format '{{.InitBinary}}'
echo "\$ docker run --help | grep -- --init"
docker run --help | grep -- --init
echo '$ docker stop -t 5, one container per line'
stop_case "no handler"          -- node /app/pid1-app.mts none
stop_case "no handler, --init"  --init -- node /app/pid1-app.mts none
stop_case "handler"             -- node /app/pid1-app.mts handler
stop_case "handler, shell form" -- /bin/sh -c "node /app/pid1-app.mts handler"
echo '$ node pid1-app.mts zombie, count of zombies after 1.5 s'
for opt in "" --init; do
  printf '%-8s' "${opt:-(none)}"
  docker run --rm $opt -v "$app:/app/pid1-app.mts:ro" "$image" \
    node /app/pid1-app.mts zombie | grep zombies
done
echo "containers left: $(docker ps -a -q | wc -l)"
