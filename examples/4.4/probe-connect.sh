#!/usr/bin/env bash
# file: examples/4.4/probe-connect.sh
# Runs each way of connecting two streams as its own process, twice. Repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
for how in pipeline pipe manual naive; do
  for r in "" "-run1"; do
    env -u NODE_OPTIONS timeout 60 node examples/4.4/connect.mts $how \
      > examples/4.4/connect-$how-output$r.txt 2>&1
  done
  # the sampled peak varies between runs; every other line must match
  diff <(grep -v sampled examples/4.4/connect-$how-output.txt) \
       <(grep -v sampled examples/4.4/connect-$how-output-run1.txt) \
    && echo "$how: two runs identical apart from the sampled peak"
  grep -h sampled examples/4.4/connect-$how-output*.txt
done
for r in "" "-run1"; do
  timeout 60 node examples/4.4/push-after-false.mts \
    > examples/4.4/push-after-false-output$r.txt 2>&1
done
diff examples/4.4/push-after-false-output.txt \
  examples/4.4/push-after-false-output-run1.txt \
  && echo "push-after-false: two runs identical"
