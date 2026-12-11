#!/usr/bin/env bash
# file: examples/3.6/actions-app/probe-forms.sh
# Usage: bash examples/3.6/actions-app/probe-forms.sh   (after `npm run build` here)
# Prints the HTML that /forms sends for its two forms, then runs the browser probe
# against the same server. Needs Google Chrome and Playwright (see browser-probe.mjs).
set -u
cd "$(dirname "$0")"
npx next start -p 3164 >/dev/null 2>&1 &
trap 'rm -f forms.html; pkill -f next-server; true' EXIT
until curl -s -o /dev/null "http://localhost:3164/forms"; do sleep 0.5; done
echo '$ curl -s localhost:3164/forms > forms.html'
curl -s "http://localhost:3164/forms" > forms.html
echo "\$ grep -oE '<(form|input|button)[^>]*>' forms.html | sed -E -f show-tags.sed"
grep -oE '<(form|input|button)[^>]*>' forms.html | sed -E -f show-tags.sed
echo '$ node browser-probe.mjs'
node browser-probe.mjs
