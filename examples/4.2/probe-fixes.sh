#!/usr/bin/env bash
# file: examples/4.2/probe-fixes.sh
# Runs the examples added or changed by the Chapter 4.2 review fixes. Run from the repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
echo "node $(node -v), $(nproc) CPUs"
echo "== regex tier-up: one fresh process per length, default and --no-regexp-tier-up"
for n in 24 26 28; do
  echo "\$ node examples/4.2/regex.mts $n"
  timeout 60 node examples/4.2/regex.mts $n
  echo "\$ node --no-regexp-tier-up examples/4.2/regex.mts $n"
  timeout 60 node --no-regexp-tier-up examples/4.2/regex.mts $n
done
echo "== shared array in one message"
echo "\$ node examples/4.2/share-array.mts"
timeout 60 node examples/4.2/share-array.mts
echo "== pool without the guards"
echo "\$ node examples/4.2/dead-pool-unguarded/dead-pool.mts"
timeout 20 node examples/4.2/dead-pool-unguarded/dead-pool.mts
echo "exit $?"
echo "== one order per job against batches (4 workers, 40000 orders)"
cd acme-orders
for batch in 1 10 100 5000; do
  echo "\$ node server/bin/price-demo.mts 4 40000 $batch"
  timeout 120 node server/bin/price-demo.mts 4 40000 $batch | grep -E '^(in place|pool)'
done
