#!/usr/bin/env bash
# file: examples/3.11/lab/lab-b-gates.sh
# Usage (repository root): bash examples/3.11/lab/lab-b-gates.sh
# Section 3.11.11: the gates of Lab B (security tests, typecheck, all tests, build).
set -u
here="$(cd "$(dirname "$0")" && pwd)"
cd "$here/../../../acme-orders" || exit 1
echo "date: $(date -u +%Y-%m-%d), Node.js $(node -v)"
echo '$ cd acme-orders'
echo '$ npm run typecheck > /dev/null && echo typecheck ok'
timeout 300 npm run typecheck > /dev/null && echo typecheck ok
echo '$ npm test | grep -E "^(✔|✖) (headers|csp|env):"'
timeout 300 npm test >"${TMPDIR:-/tmp}/lab-b-test.log" 2>&1
grep -E "^(✔|✖) (headers|csp|env):" "${TMPDIR:-/tmp}/lab-b-test.log" | sed -E 's/ \([0-9.]+ms\)//'
echo '$ npm test | grep -E "^ℹ (tests|pass|fail)"'
grep -E "^ℹ (tests|pass|fail)" "${TMPDIR:-/tmp}/lab-b-test.log"
echo '$ npm run build:web-next | grep -E "^▲|^ƒ Proxy"'
timeout 600 npm run build:web-next | grep -E "^▲|^ƒ Proxy"
