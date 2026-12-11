#!/usr/bin/env bash
# file: examples/3.6/clinic-app/probe-blank.sh
# Usage: export PLAYWRIGHT_DIR=/opt/node-tools/node_modules/playwright
#        bash examples/3.6/clinic-app/probe-blank.sh   (it builds first)
# Mistake 6 of Section 3.6.12: the blank page after a no-JavaScript POST.
set -u
source "$(dirname "$0")/clinic-lib.sh"
build_quiet
start
echo "# 6. the blank page after a POST without JavaScript"
say "node examples/3.6/clinic-app/browser-blank.mjs"
node browser-blank.mjs >"$LOG.out" 2>&1; fold -s -w 88 "$LOG.out" | sed "s/ *$//"
