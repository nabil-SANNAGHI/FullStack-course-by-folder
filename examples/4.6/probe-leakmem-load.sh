#!/usr/bin/env bash
# file: examples/4.6/probe-leakmem-load.sh
# Section 4.6.4: leakmem.mts "off" 30 times while 8 busy loops keep 4 CPUs loaded.
# Counts differ from run to run; the saved output is one run. Run from the repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
pids=""
for i in 1 2 3 4 5 6 7 8; do
  timeout 100 node -e 'for(;;){}' &
  pids="$pids $!"
done
sleep 1
{
  echo "30 runs of leakmem.mts off under load (count, last line):"
  for i in $(seq 1 30); do
    timeout 60 env -u NODE_OPTIONS node --expose-gc examples/4.6/leakmem.mts off |
      tail -1
  done | sort | uniq -c
}
kill $pids
