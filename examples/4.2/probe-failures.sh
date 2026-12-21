#!/usr/bin/env bash
# file: examples/4.2/probe-failures.sh (failure modes, a missing listener, a memory limit)
cd "$(dirname "$0")/../.." || exit 1
echo "$ bash examples/4.2/probe-failures.sh"
echo "-- modes.mts"
timeout 60 env -u NODE_OPTIONS node examples/4.2/modes.mts
echo "-- no-listener.mts (bounded by timeout 20)"
timeout 20 env -u NODE_OPTIONS node examples/4.2/no-listener.mts 2>&1 \
  | grep -v '^    at '
echo "exit code ${PIPESTATUS[0]}"
echo "-- limits.mts 32 (NODE_OPTIONS unset)"
timeout 60 env -u NODE_OPTIONS node examples/4.2/limits.mts 32
echo "-- limits.mts 128 (NODE_OPTIONS unset)"
timeout 60 env -u NODE_OPTIONS node examples/4.2/limits.mts 128 | tail -2
