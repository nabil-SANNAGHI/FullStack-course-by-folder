#!/usr/bin/env bash
# file: examples/4.3/clinic/probe-clinic.sh (the four clinic cases; no ports)
cd "$(dirname "$0")/../../.." || exit 1
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
C=examples/4.3/clinic
node -v
echo "-- case a"
timeout 20 node $C/a-broken.mts
timeout 20 node $C/a-fixed.mts
echo "-- case b (a fresh process per size)"
for n in 2000 4000 8000 10000; do
  timeout 120 env -u NODE_OPTIONS node $C/b-broken.mts $n
  timeout 20 env -u NODE_OPTIONS node $C/b-fixed.mts $n
done
echo "-- case c"
timeout 20 node $C/c-endian.mts
echo "-- case d"
timeout 20 node $C/d-transfer.mts
