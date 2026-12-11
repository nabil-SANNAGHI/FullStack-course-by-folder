#!/usr/bin/env bash
# file: examples/3.7/streams/stamp.sh
# Usage: bash examples/3.7/streams/stamp.sh <curl arguments>
# Runs `curl -sN <arguments>` and prefixes each line with the milliseconds since start.
start=${EPOCHREALTIME/./}
curl -sN "$@" | while IFS= read -r line; do
  now=${EPOCHREALTIME/./}
  printf '%5d ms  %s\n' $(((now - start) / 1000)) "$line"
done
