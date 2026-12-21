#!/usr/bin/env bash
# file: examples/4.4/probe-reading.sh
# Runs examples/4.4/read-modes.mts twice and compares the outputs. Run from the repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
timeout 60 node examples/4.4/read-modes.mts > examples/4.4/read-modes-output.txt 2>&1
timeout 60 node examples/4.4/read-modes.mts > examples/4.4/read-modes-output-run1.txt 2>&1
cmp examples/4.4/read-modes-output.txt examples/4.4/read-modes-output-run1.txt \
  && echo "two runs identical"
