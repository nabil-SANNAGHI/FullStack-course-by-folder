#!/usr/bin/env bash
# file: examples/4.4/probe-writing.sh
# Runs the writing examples twice and compares. Run from the repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
run() { # name, output stem, args...
  local name=$1 stem=$2; shift 2
  for r in "" "-run1"; do
    env -u NODE_OPTIONS timeout 60 node examples/4.4/$name.mts "$@" \
      > examples/4.4/$stem-output$r.txt 2>&1
  done
  diff examples/4.4/$stem-output.txt examples/4.4/$stem-output-run1.txt \
    && echo "$stem: two runs identical"
}
run backpressure backpressure
run ignore-false ignore-false
run ignore-false honour-false honour
