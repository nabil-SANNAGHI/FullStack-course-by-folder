#!/usr/bin/env bash
# file: examples/5.9/probe-first-service.sh
# WARNING: this script overwrites the saved outputs of its examples (and the -run1
# twins) in examples/5.9; run it to re-save them, then read `git diff`.
# Runs first-service twice (Section 5.9.2) and diffs the runs, and saves the shipped
# source lines that the section quotes. Run from the repository root. The service
# listens on port 0 and is closed by the program; no clock.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.9
for r in "" "-run1"; do
  { echo "\$ node scripts/run-nest-example.mjs examples/5.9/first-service.mts"
    timeout 120 node scripts/run-nest-example.mjs examples/5.9/first-service.mts 2>&1
  } > $out/first-service-output$r.txt
  ( cd node_modules/@nestjs/microservices || exit 1
    echo "\$ grep -n \"TCP_DEFAULT\" constants.js"
    grep -n "TCP_DEFAULT" constants.js
    echo "\$ grep -n \"delimiter = \" helpers/json-socket.js"
    grep -n "delimiter = " helpers/json-socket.js
    echo "\$ grep -n \"length + this.delimiter\" helpers/json-socket.js"
    grep -n "length + this.delimiter" helpers/json-socket.js
  ) > $out/tcp-source-lines-output$r.txt
done
for f in first-service tcp-source-lines; do
  diff $out/$f-output.txt $out/$f-output-run1.txt \
    && echo "$f: two runs identical" || echo "$f: runs differ (above)"
done
