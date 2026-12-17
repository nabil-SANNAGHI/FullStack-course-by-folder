#!/usr/bin/env bash
# file: examples/3.10/lab-gates.sh
# Usage (repository root): bash examples/3.10/lab-gates.sh a|b
# Sections 3.10.10 and 3.10.11: the three gates of the labs (typecheck, tests, build).
# "b" runs them on the tree as it is. "a" first puts the Lab A version of
# web-next/test/perf.test.mts (the file as committed in Section 3.10.10) in place of
# the Lab B one and puts the current file back on exit. Every step is bounded.
set -u
here="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$here/../.." && pwd)"
cd "$root/acme-orders" || exit 1
T=web-next/test/perf.test.mts
keep=$(mktemp)
cp "$T" "$keep"
trap 'cp "$keep" "$T"; rm -f "$keep"' EXIT
if [ "${1:-b}" = a ]; then
  git -C "$root" show 8484143:acme-orders/$T > "$T" || exit 1
fi
echo "date: $(date -u +%Y-%m-%d), Node.js $(node -v)"
echo '$ cd acme-orders'
echo '$ npm run typecheck > /dev/null && echo typecheck ok'
timeout 300 npm run typecheck > /dev/null && echo typecheck ok
echo '$ npm test | grep -E "^ℹ (tests|pass|fail)"'
timeout 300 npm test | grep -E "^ℹ (tests|pass|fail)"
echo '$ npm run build:web-next | grep -E "^▲|^ƒ Proxy"'
timeout 600 npm run build:web-next | grep -E "^▲|^ƒ Proxy"
