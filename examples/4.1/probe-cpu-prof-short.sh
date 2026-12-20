#!/usr/bin/env bash
# file: examples/4.1/probe-cpu-prof-short.sh
# Section 4.1.9: a profile of a run that lasts a few milliseconds. Repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
echo "node $(node -v)"
rm -rf examples/4.1/cpu-prof/prof-short
echo "$ node --cpu-prof --cpu-prof-dir=examples/4.1/cpu-prof/prof-short spin-short.mts"
timeout 20 node --cpu-prof --cpu-prof-dir=examples/4.1/cpu-prof/prof-short \
  examples/4.1/cpu-prof/spin-short.mts
echo "$ node examples/4.1/cpu-prof/top-self.mts examples/4.1/cpu-prof/prof-short"
timeout 20 node examples/4.1/cpu-prof/top-self.mts examples/4.1/cpu-prof/prof-short
rm -rf examples/4.1/cpu-prof/prof-short
