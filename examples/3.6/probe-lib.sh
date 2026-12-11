#!/usr/bin/env bash
# file: examples/3.6/probe-lib.sh
# Shared helpers for the Chapter 3.6 probes (source this file). Every probe builds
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

# build_quiet: `npm run build` in the current folder; print its output only on failure.
build_quiet() {
  local out
  out=$(mktemp)
  if ! timeout 600 npm run build >"$out" 2>&1; then
    echo "build failed in $PWD:" >&2
    sed 's/\x1b\[[0-9;]*m//g' "$out" | tail -30 >&2
    exit 1
  fi
}
