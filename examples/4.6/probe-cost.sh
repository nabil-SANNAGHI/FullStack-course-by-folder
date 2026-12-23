#!/usr/bin/env bash
# file: examples/4.6/probe-cost.sh
# Runs the 4.6.10 cost loop three times and the request log twice. Run from the repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.6
t="timeout 120 env -u NODE_OPTIONS node"
for r in "" "-run1" "-run2"; do
  {
    echo '$ for m in none run get hook; do env -u NODE_OPTIONS node '\
'examples/4.6/cost.mts $m; done'
    for m in none run get hook; do $t $out/cost.mts $m 2>&1; done
    echo '$ for m in run get; do env -u NODE_OPTIONS node \'
    echo '  --no-async-context-frame examples/4.6/cost.mts $m; done'
    for m in run get; do $t --no-async-context-frame $out/cost.mts $m 2>&1; done
    echo '$ for f in "" --no-async-context-frame; do node $f '\
'examples/4.6/cost.mts impl; done'
    for f in "" --no-async-context-frame; do
      timeout 60 node $f $out/cost.mts impl 2>&1
    done
  } > $out/cost-output$r.txt
done
for r in "" "-run1"; do
  for m in context none; do
    { echo "\$ node examples/4.6/request-log.mts $m"
      timeout 60 node $out/request-log.mts $m 2>&1; } > $out/request-log-$m-output$r.txt
  done
done
for m in context none; do
  diff <(sed -E 's/-[0-9a-f]{4}\]/-xxxx]/' $out/request-log-$m-output.txt) \
       <(sed -E 's/-[0-9a-f]{4}\]/-xxxx]/' $out/request-log-$m-output-run1.txt) \
    && echo "$m: two runs identical after normalising the 4-hex suffix"
done
