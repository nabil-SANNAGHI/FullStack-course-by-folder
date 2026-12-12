#!/usr/bin/env bash
# file: examples/3.9/lab/gates.sh
# Usage (repository root): bash examples/3.9/lab/gates.sh
# Section 3.9.10 and 3.9.11 gates at the end of the chapter: typecheck, the seo: and
# i18n: tests, the test totals (293) and the SHA-256 of the committed font file.
# Varying: the milliseconds after each test name.
set -u
root="$(cd "$(dirname "$0")/../../.." && pwd)"
cd "$root/acme-orders"
echo '$ cd acme-orders'
echo '$ npm run typecheck > /dev/null && echo typecheck ok'
npm run typecheck > /dev/null && echo typecheck ok
echo '$ npm test | grep -E "^✔ seo: "'
npm test | grep -E '^✔ seo: '

cd "$root/acme-orders/web-next"
echo '$ cd acme-orders/web-next'
echo '$ sha256sum src/fonts/Inter-latin.woff2 | cut -d" " -f1'
sha256sum src/fonts/Inter-latin.woff2 | cut -d" " -f1

cd "$root/acme-orders"
echo '$ cd ..'
echo '$ npm run typecheck > /dev/null && echo typecheck ok'
npm run typecheck > /dev/null && echo typecheck ok
echo '$ npm test | grep -E "^ℹ (tests|pass|fail)"'
npm test | grep -E '^ℹ (tests|pass|fail)'
echo '$ npm test | grep -E "^✔ i18n: "'
npm test | grep -E '^✔ i18n: '
