#!/usr/bin/env bash
# file: examples/4.2/clinic/probe-clinic.sh (the four clinic cases; no ports)
cd "$(dirname "$0")/../../.." || exit 1
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
C=examples/4.2/clinic
echo "-- case a broken"
timeout 20 env -u NODE_OPTIONS node $C/a-broken.mts 2>&1 | grep -v '^    at '
echo "exit code ${PIPESTATUS[0]}"
echo "-- case a fixed"
timeout 20 env -u NODE_OPTIONS node $C/a-fixed.mts 2>&1 | grep -v '^    at '
echo "-- case b from the repo root"
timeout 20 node $C/b-broken.mts
timeout 20 node $C/b-fixed.mts
echo "-- case b from examples/4.2/clinic"
(cd $C && timeout 20 node b-broken.mts)
echo "-- case b from examples"
(cd examples && timeout 20 node 4.2/clinic/b-broken.mts)
(cd examples && timeout 20 node 4.2/clinic/b-fixed.mts)
echo "-- case c"
for i in 1 2 3; do timeout 60 node $C/c-lost.mts; done
echo "-- case d broken"
timeout 20 node $C/d-broken.mts 2>&1 | grep -v '^    at '
echo "-- case d fixed"
timeout 20 node $C/d-fixed.mts 2>&1 | grep -v '^    at '
