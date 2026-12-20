#!/usr/bin/env bash
# file: examples/4.1/probe-v8.sh
# Runs the Section 4.1.3 examples. Run from the repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
echo "node $(node -v)"
echo "$ node --v8-options | grep -E '^  --(trace-opt|trace-deopt|max-old-space-size) '"
node --v8-options | grep -E '^  --(trace-opt|trace-deopt|max-old-space-size) '
echo "$ node --help | grep -E 'v8-pool-size'"
node --help | grep -E 'v8-pool-size'
echo "$ node --trace-opt examples/4.1/trace-tiers.mts | filtered"
node --trace-opt examples/4.1/trace-tiers.mts \
  | grep -E "lineTotal|^sum" | sed -E 's/0x[0-9a-f]+/0x…/g; s/, reason: [a-z ]+//' \
  | sed -E 's/<JSFunction lineTotal[^>]*>/lineTotal/'
echo "$ three runs: mode and took"
for i in 1 2 3; do
  node --trace-opt examples/4.1/trace-tiers.mts | grep -E "lineTotal" \
    | grep -oE "ConcurrencyMode::k[A-Za-z]+|took [0-9., ]+ ms" | tr '\n' ';'; echo
done
echo "$ node --v8-pool-size=1 --trace-opt (concurrent?)"
node --v8-pool-size=1 --trace-opt examples/4.1/trace-tiers.mts | grep lineTotal \
  | grep -oE "ConcurrencyMode::k[A-Za-z]+|took [0-9., ]+ ms" | tr '\n' ';'; echo
echo "$ node --single-threaded --trace-opt (concurrent?)"
node --single-threaded --trace-opt examples/4.1/trace-tiers.mts | grep lineTotal \
  | grep -oE "ConcurrencyMode::k[A-Za-z]+|took [0-9., ]+ ms" | tr '\n' ';'; echo
echo "$ env -u NODE_OPTIONS node examples/4.1/heap-limit.mts"
env -u NODE_OPTIONS node examples/4.1/heap-limit.mts
echo "$ env -u NODE_OPTIONS node --max-old-space-size=64 examples/4.1/heap-limit.mts"
env -u NODE_OPTIONS node --max-old-space-size=64 examples/4.1/heap-limit.mts
echo "$ NODE_OPTIONS=--max-old-space-size=512 node examples/4.1/heap-limit.mts"
NODE_OPTIONS=--max-old-space-size=512 node examples/4.1/heap-limit.mts
echo "$ node examples/4.1/argv.mts --max-old-space-size=64"
node examples/4.1/argv.mts --max-old-space-size=64
