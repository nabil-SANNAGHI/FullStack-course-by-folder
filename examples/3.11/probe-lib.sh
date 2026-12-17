#!/usr/bin/env bash
# file: examples/3.11/probe-lib.sh
# Shared helpers for the Chapter 3.11 probes (source this file). Every probe builds
# before it starts a server, and every wait below is bounded, so a failed build or a
# server that never starts stops the probe with a message instead of hanging.

# wait_for <url> [seconds]: poll until the URL answers; exit 1 after the limit.
wait_for() {
  local url=$1 limit=${2:-90} tries=0
  until curl -s -o /dev/null --max-time 2 "$url"; do
    tries=$((tries + 1))
    if [ "$tries" -ge $((limit * 2)) ]; then
      echo "timeout: $url gave no answer within ${limit}s" >&2
      exit 1
    fi
    sleep 0.5
  done
}

# need_install: stop with a clear message when `npm install` has not been run in the
# current folder (a fresh clone has no node_modules).
need_install() {
  if [ ! -d node_modules/next ]; then
    echo "node_modules/next is missing in $PWD: run 'npm install' there first" >&2
    exit 1
  fi
}

# build_quiet: `npm run build` in the current folder; print its output only on failure.
build_quiet() {
  need_install
  local out
  out=$(mktemp)
  if ! timeout 600 npm run build >"$out" 2>&1; then
    echo "build failed in $PWD:" >&2
    sed 's/\x1b\[[0-9;]*m//g' "$out" | tail -30 >&2
    exit 1
  fi
}

# start_next <port>: start `next start` in the current folder in its own process group
# and remember the group id in SERVER_PGID. Refuses a port that already answers.
start_next() {
  local port=$1
  if curl -s -o /dev/null --max-time 1 "http://localhost:$port/"; then
    echo "port $port is already in use; stop that server first" >&2
    exit 1
  fi
  setsid node node_modules/next/dist/bin/next start -p "$port" >server.log 2>&1 &
  SERVER_PGID=$!
  wait_for "http://localhost:$port/"
}

# stop_next: kill only the server this probe started (by process group id).
stop_next() {
  [ -n "${SERVER_PGID:-}" ] && kill -- "-$SERVER_PGID" 2>/dev/null
  SERVER_PGID=
  return 0
}

# build_table: build once; on success print the route table (from "Route (app)" on),
# on failure print the last lines and exit 1.
build_table() {
  need_install
  local out
  out=$(mktemp)
  if ! timeout 600 npm run build >"$out" 2>&1; then
    echo "build failed in $PWD:" >&2
    sed 's/\x1b\[[0-9;]*m//g' "$out" | tail -30 >&2
    exit 1
  fi
  sed 's/\x1b\[[0-9;]*m//g' "$out" | sed -n '/^Route (app)/,$p'
}

# need_docker: stop with one line when the Docker daemon does not answer.
need_docker() {
  if ! docker info >/dev/null 2>&1; then
    echo "no Docker daemon: start Docker (in the sandbox of this book: dockerd --data-root D" \
      "--exec-root E -H unix://D/d.sock, then export DOCKER_HOST=unix://D/d.sock)" >&2
    exit 1
  fi
}

# free_port <port>: stop when something already answers on the loopback port.
free_port() {
  if curl -s -o /dev/null --max-time 1 "http://127.0.0.1:$1/"; then
    echo "port $1 is already in use; stop that server first" >&2
    exit 1
  fi
}
