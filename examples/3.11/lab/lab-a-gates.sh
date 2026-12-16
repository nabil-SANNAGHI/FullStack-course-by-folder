#!/usr/bin/env bash
# file: examples/3.11/lab/lab-a-gates.sh
# Usage (repository root): bash examples/3.11/lab/lab-a-gates.sh
# Section 3.11.10: the three gates of Lab A (typecheck, tests, build). Bounded steps.
set -u
here="$(cd "$(dirname "$0")" && pwd)"
cd "$here/../../../acme-orders" || exit 1
echo "date: $(date -u +%Y-%m-%d), Node.js $(node -v)"
echo '$ cd acme-orders'
echo '$ npm run typecheck > /dev/null && echo typecheck ok'
timeout 300 npm run typecheck > /dev/null && echo typecheck ok
echo '$ npm test | grep -E "^ℹ (tests|pass|fail)"'
timeout 300 npm test | grep -E "^ℹ (tests|pass|fail)"
echo '$ npm run build:web-next | grep -E "^▲|^ƒ Proxy"'
timeout 600 npm run build:web-next | grep -E "^▲|^ƒ Proxy"
