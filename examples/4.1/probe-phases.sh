#!/usr/bin/env bash
# file: examples/4.1/probe-phases.sh
# Runs the Section 4.1.5 example. Run from the repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
echo "node $(node -v)"
if curl -s -m 1 localhost:3601/ >/dev/null; then echo "port 3601 busy"; exit 1; fi
echo "$ node examples/4.1/phases.mts"
node examples/4.1/phases.mts
