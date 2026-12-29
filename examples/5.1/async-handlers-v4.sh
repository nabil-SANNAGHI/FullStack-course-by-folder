#!/usr/bin/env bash
# file: examples/5.1/async-handlers-v4.sh
# Runs async-handlers.mts against Express 4.22.3, installed in a temporary folder that
# is deleted on exit (the repository keeps Express 5.3.0). Shared with Section 5.1.9.
# Run from the repository root; the saved output is
# examples/5.1/async-handlers-v4-output.txt (and its -run1 twin: probe-lifecycle.sh).
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
repo=$(pwd)
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
cd "$work" || exit 1
echo '{"name":"probe","private":true,"type":"module"}' > package.json
if ! timeout 120 npm install --no-audit --no-fund --ignore-scripts --save-exact \
    express@4.22.3 >npm.log 2>&1; then
  echo "express 4.22.3: not run (npm install failed)"
  exit 0
fi
cp "$repo/examples/5.1/async-handlers.mts" .
env -u NODE_ENV timeout 30 node async-handlers.mts 2>&1
