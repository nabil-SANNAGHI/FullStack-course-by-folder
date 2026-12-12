#!/usr/bin/env bash
# file: examples/3.8/lab/gates.sh
# Usage (repository root): bash examples/3.8/lab/gates.sh
# Section 3.8.11 gates: typecheck, the test totals with the six new tests, the build.
# Varying: the milliseconds after each test name.
set -u
cd "$(dirname "$0")/../../../acme-orders"
echo '$ cd acme-orders'
echo '$ npm run typecheck > /dev/null && echo typecheck ok'
npm run typecheck > /dev/null && echo typecheck ok
echo '$ npm test | grep -E "^ℹ (tests|pass|fail)"'
npm test | grep -E "^ℹ (tests|pass|fail)"
pattern='^✔ (rules|proxy): '
echo "\$ npm test | grep -E \"$pattern\""
npm test | grep -E "$pattern"
echo '$ npm run build:web-next > /dev/null && echo build ok'
npm run build:web-next > /dev/null && echo build ok
