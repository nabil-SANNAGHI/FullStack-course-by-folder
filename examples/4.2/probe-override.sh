#!/usr/bin/env bash
# file: examples/4.2/probe-override.sh (ONE run: limit 32 MB under the sandbox's NODE_OPTIONS)
cd "$(dirname "$0")/../.." || exit 1
echo "$ bash examples/4.2/probe-override.sh"
echo "NODE_OPTIONS=$NODE_OPTIONS"
start=$(date +%s)
timeout 20 node examples/4.2/limits.mts 32 | tail -4
echo "exit code ${PIPESTATUS[0]} after $(( $(date +%s) - start )) s"
