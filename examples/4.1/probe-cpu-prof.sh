#!/usr/bin/env bash
# file: examples/4.1/probe-cpu-prof.sh
# Runs the Section 4.1.9 examples. Run from the repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
echo "node $(node -v)"
rm -rf examples/4.1/cpu-prof/prof
echo "$ node --cpu-prof --cpu-prof-dir=examples/4.1/cpu-prof/prof examples/4.1/cpu-prof/spin.mts"
timeout 60 node --cpu-prof --cpu-prof-dir=examples/4.1/cpu-prof/prof \
  examples/4.1/cpu-prof/spin.mts
echo "$ ls examples/4.1/cpu-prof/prof | wc -l"
ls examples/4.1/cpu-prof/prof | wc -l
echo "$ node examples/4.1/cpu-prof/top-self.mts"
timeout 20 node examples/4.1/cpu-prof/top-self.mts
