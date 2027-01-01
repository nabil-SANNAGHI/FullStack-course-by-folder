#!/usr/bin/env bash
# file: examples/5.7/lab-b-demo.sh
# Lab B's demo (Section 5.7.12), adapted from examples/5.7/lab-a-demo.sh: builds the
# application (`npm run build:nest`), checks that ports 3745 to 3747 are free, and runs
# lab-b-demo.mjs under `timeout -k` in a temporary folder that is removed on every exit
# (it holds the file store and the SQLite file). The script is the only process; it
# closes every app it opens. It reads the LIVE tree. Run from the repository root.
cd "$(dirname "$0")/../.." || exit 1
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
code() { curl -s -o /dev/null -m 3 -w '%{http_code}' "$@"; }
for port in 3745 3746 3747; do
  [ "$(code http://127.0.0.1:$port/health)" = 000 ] || { echo "port $port is in use"; exit 1; }
done
(cd acme-orders && npm run build:nest > /dev/null 2>&1) || { echo "build failed"; exit 1; }
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
echo '$ node examples/5.7/lab-b-demo.mjs'
DEMO_DIR=$tmp timeout -k 2 60 node --disable-warning=ExperimentalWarning \
  examples/5.7/lab-b-demo.mjs 2>&1
echo "exit: $?"
echo "ports after: $(code http://127.0.0.1:3745/health) $(code http://127.0.0.1:3746/health)" \
  "$(code http://127.0.0.1:3747/health) (000: nothing listens)"
