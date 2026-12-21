#!/usr/bin/env bash
# file: examples/4.7/probe-dns-tls.sh
# Runs the three 4.7.9 examples twice and diffs the runs. Run from the repo root.
# tls.mts needs the openssl CLI; it makes a test-only certificate in a temp dir.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.7
norm() { sed -E 's/127\.0\.0\.1:[0-9]+/127.0.0.1:PORT/g'; }
for r in "" "-run1"; do
  {
    echo "\$ node examples/4.7/dns-pool.mts"
    timeout 60 node examples/4.7/dns-pool.mts 2>&1 | norm
  } > $out/dns-pool-output$r.txt
  {
    echo "\$ UV_THREADPOOL_SIZE=8 node examples/4.7/dns-pool.mts"
    UV_THREADPOOL_SIZE=8 timeout 60 node examples/4.7/dns-pool.mts 2>&1 | norm
  } > $out/dns-pool8-output$r.txt
  for k in connection-errors tls; do
    {
      echo "\$ node examples/4.7/$k.mts"
      timeout 60 node examples/4.7/$k.mts 2>&1 | norm
    } > $out/$k-output$r.txt
  done
done
for k in dns-pool dns-pool8 connection-errors tls; do
  diff $out/$k-output.txt $out/$k-output-run1.txt && echo "$k: two runs identical"
done
