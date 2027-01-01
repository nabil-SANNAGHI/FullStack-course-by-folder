#!/usr/bin/env bash
# file: examples/5.10/lab-a-demo.sh
# Lab A's demo (Section 5.10.11), adapted from examples/5.9/lab-a-demo.sh: builds the
# application (`npm run build:nest`), checks that the reserved port 3745 is free, and runs
# lab-a-demo.mjs under `timeout -k`. The demo starts the compiled entry point as a child
# and stops it with SIGTERM; the script ends by checking that nothing listens on the port
# and that no demo process is left. It reads the LIVE tree. Run from the repository root.
cd "$(dirname "$0")/../.." || exit 1
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
code() { curl -s -o /dev/null -m 3 -w '%{http_code}' "$@"; }
[ "$(code http://127.0.0.1:3745/livez)" = 000 ] || { echo "the demo port is in use"; exit 1; }
(cd acme-orders && npm run build:nest > /dev/null 2>&1) || { echo "build failed"; exit 1; }
echo '$ node examples/5.10/lab-a-demo.mjs'
timeout -k 2 60 node --disable-warning=ExperimentalWarning examples/5.10/lab-a-demo.mjs 2>&1
echo "exit: $?"
echo "after: $(code http://127.0.0.1:3745/livez) (000: nothing listens)"
echo "demo processes left: $(pgrep -fc '^[^ ]*node( .*)? .*(examples/5.10/lab-a-demo|api-nest/dist/api-nest/bin/serve-nest)')"
