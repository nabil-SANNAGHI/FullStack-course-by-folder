#!/usr/bin/env bash
# file: examples/4.2/probe-shared.sh (five runs of the lost-update loop, then wait-notify)
cd "$(dirname "$0")/../.." || exit 1
echo "$ bash examples/4.2/probe-shared.sh"
for i in 1 2 3 4 5; do
  echo "run $i"
  timeout 60 node examples/4.2/shared-counter.mts
done
echo "wait-notify"
timeout 30 node examples/4.2/wait-notify.mts
