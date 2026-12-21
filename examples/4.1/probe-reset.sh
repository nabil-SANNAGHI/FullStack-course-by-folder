#!/usr/bin/env bash
# file: examples/4.1/probe-reset.sh
# Runs reset-trap.mts with and without a sleep after reset(). Repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
echo "node $(node -v)"
for g in 0 30; do
  echo "$ node examples/4.1/reset-trap.mts $g"
  timeout 10 node examples/4.1/reset-trap.mts $g
done
