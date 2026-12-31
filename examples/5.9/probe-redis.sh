#!/usr/bin/env bash
# file: examples/5.9/probe-redis.sh
# WARNING: this script overwrites the saved outputs of its example (and the -run1
# twin) in examples/5.9; run it to re-save them, then read `git diff`.
# Starts a throwaway redis-server on a free port (a temp folder, no persistence), runs
# redis-transport (Section 5.9.9) twice, diffs the runs and stops ONLY the server it
# started, by pid. Run from the repository root. npm test never runs this.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
source examples/5.9/plan-probes/redis-throwaway.sh
out=examples/5.9
start_redis
trap stop_redis EXIT
for r in "" "-run1"; do
  { echo "\$ node scripts/run-nest-example.mjs examples/5.9/redis-transport.mts"
    timeout 120 node scripts/run-nest-example.mjs examples/5.9/redis-transport.mts 2>&1
  } > $out/redis-transport-output$r.txt
done
diff $out/redis-transport-output.txt $out/redis-transport-output-run1.txt \
  && echo "redis-transport: two runs identical" || echo "redis-transport: runs differ (above)"
