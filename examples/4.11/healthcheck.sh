#!/usr/bin/env bash
# file: examples/4.11/healthcheck.sh
# Builds examples/4.11/image (a HEALTHCHECK image), runs it and prints the Health states
# over time, then stops it with `docker stop` (default grace period) with and without a
# SIGTERM handler. If no daemon answers, starts a private dockerd (as pid1.sh does) and
# stops it by the pid in its own pidfile. stdout: the output; stderr: the stop times
# (samples). Prints "not run" when no daemon starts. Run from the repository root, twice:
#   bash examples/4.11/healthcheck.sh > examples/4.11/healthcheck-output.txt \
#     2> examples/4.11/healthcheck-samples.txt
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
home=/tmp/dk311
base=node:26.14.0-bookworm-slim
ctx="$PWD/examples/4.11/image"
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
trap 'docker rm -f hc411 >/dev/null 2>&1; docker rmi -f acme-health >/dev/null 2>&1
  stop_daemon; rm -rf "$work"' EXIT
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


echo '$ bash examples/4.11/healthcheck.sh'
echo '$ docker build -t acme-health examples/4.11/image'
docker build -q -t acme-health "$ctx" >/dev/null && echo "built"
echo '$ docker inspect acme-health (Config.Healthcheck)'
docker inspect --format '{{.Config.Healthcheck.Test}}
interval {{.Config.Healthcheck.Interval}}, timeout {{.Config.Healthcheck.Timeout}}
start period {{.Config.Healthcheck.StartPeriod}}, retries {{.Config.Healthcheck.Retries}}' \
  acme-health
echo '$ docker run --rm --entrypoint which BASE curl'
docker run --rm --entrypoint which "$base" curl; echo "exit $?"
echo '$ docker run -d acme-health; docker inspect each second (State.Status, Health)'
docker run -d --name hc411 acme-health >/dev/null
last=""
for _ in $(seq 1 12); do
  now=$(docker inspect -f \
    '{{.State.Status}} {{.State.Health.Status}} streak {{.State.Health.FailingStreak}}' \
    hc411)
  [ "$now" = "$last" ] || echo "$now"
  last=$now
  sleep 1
done
code=$(docker inspect -f '{{(index .State.Health.Log 0).ExitCode}}' hc411)
echo "last check exit code: $code"
echo "restarts: $(docker inspect -f '{{.RestartCount}}' hc411)"
docker rm -f hc411 >/dev/null
# stop_case LABEL [docker run options]: wait for the log line, plain `docker stop`.
stop_case() {
  local label=$1; shift
  docker run -d --name hc411 "$@" acme-health >/dev/null
  for _ in $(seq 1 40); do
    docker logs hc411 2>&1 | grep -q '^listening' && break
    sleep 0.25
  done
  local t0=$(date +%s%N)
  docker stop hc411 >/dev/null
  echo "stop $label $((($(date +%s%N) - t0) / 1000000)) ms" >&2
  printf '%-12s exit %s\n' "$label" "$(docker inspect -f '{{.State.ExitCode}}' hc411)"
  docker rm hc411 >/dev/null
}
echo '$ docker stop (no -t), one container per line'
stop_case "handler"
stop_case "no handler" -e NO_HANDLER=1
echo "containers left: $(docker ps -a -q | wc -l)"
