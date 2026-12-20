#!/usr/bin/env bash
# file: examples/4.1/probe-reset-gap.sh
# Section 4.1.8: a 60 ms block a few milliseconds after reset(). Run from the repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
echo "node $(node -v)"
echo "$ node examples/4.1/reset-gap.mts"
timeout 120 node examples/4.1/reset-gap.mts
