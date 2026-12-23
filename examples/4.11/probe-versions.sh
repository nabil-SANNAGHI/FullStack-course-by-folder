#!/usr/bin/env bash
# file: examples/4.11/probe-versions.sh
# WARNING: this script overwrites the saved output files of its example (and their
# -run1 twins) in examples/4.11; run it to re-save them, then read `git diff`.
# Prints the versions and machine facts named in the Chapter 4.11 version box.
# If no Docker daemon answers, starts a private dockerd (socket and pidfile in
# /tmp/dk311, the data root of the Chapter 3.11 probes), and stops it by the pid in its
# own pidfile when the script ends. A daemon that already answered is left alone.
# Prints "not run" for the Docker facts when no daemon can start.
# Run from the repository root: timeout 300 bash examples/4.11/probe-versions.sh
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
home=/tmp/dk311
image=node:26.14.0-bookworm-slim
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
trap 'stop_daemon; rm -rf "$work"' EXIT

echo "NODE_OPTIONS \"${NODE_OPTIONS:-}\""
echo "node $(node -v)"
echo "typescript $(node -p 'require("./node_modules/typescript/package.json").version')"
echo "@types/node $(node -p 'require("./node_modules/@types/node/package.json").version')"
echo "tsx $(node -p 'require("./node_modules/tsx/package.json").version')"
echo "nproc $(nproc)"
echo "platform $(uname -sm)"
echo "uid $(id -u)"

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
if ! docker info >/dev/null 2>&1; then
  echo "docker: not run (no daemon answered and dockerd did not start)"
  exit 0
fi
echo "dockerd started by this probe: $started"
docker version --format 'client {{.Client.Version}} api {{.Client.APIVersion}}'
docker version --format 'server {{.Server.Version}} api {{.Server.APIVersion}}'
docker info 2>/dev/null | grep -E "Server Version|Storage Driver|Cgroup|Init Binary"
if docker image inspect "$image" >/dev/null 2>&1; then
  echo "image $image: present"
  echo "digest $(docker image inspect --format '{{index .RepoDigests 0}}' "$image")"
  echo "node in image: $(docker run --rm "$image" node -v)"
else
  echo "image $image: not present (not pulled by this probe)"
fi
echo "containers left: $(docker ps -a -q | wc -l)"
stop_daemon
sleep 1
echo "dockerd left: $(pgrep -x dockerd | wc -l)"
echo "containerd left: $(pgrep -f containerd | wc -l)"
