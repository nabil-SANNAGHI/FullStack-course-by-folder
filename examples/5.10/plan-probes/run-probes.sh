#!/usr/bin/env bash
# Runs every Chapter 5.10 plan probe that needs no Docker and no copy of acme-orders and
# saves the output next to this file. Everything happens in mktemp folders (the pinned
# packages are installed there, never in the repository); no other process is touched;
# each child a probe starts is signalled or killed by the pid it started. No port or pid
# reaches an output file. The load probe reads server/bin/load.mts by file URL.
# Usage, from the repository root:
#   bash examples/5.10/plan-probes/run-probes.sh [suffix]      (suffix "-run1" for the twin)
set -u
HERE=$(cd "$(dirname "$0")" && pwd)
ROOT=$(cd "$HERE/../../.." && pwd)
SUF=${1:-}
source /opt/nvm/nvm.sh >/dev/null 2>&1; nvm use 26 >/dev/null 2>&1
N=${NM:-}; OWN=""
if [ -z "$N" ]; then N=$(bash "$HERE/install-scratch.sh"); OWN=$N; fi
W=$(mktemp -d)
cleanup() { rm -rf "$W"; [ -z "$OWN" ] || rm -rf "$OWN"; }
trap cleanup EXIT
ln -s "$N/node_modules" "$W/node_modules"
cp "$HERE/tsconfig.probe.json.txt" "$W/tsconfig.json"
cp "$HERE/tsconfig.build.probe.json.txt" "$W/tsconfig.build.json"
# strip what varies between runs: durations and temporary folder names
norm() { sed -E 's#/tmp/tmp\.[A-Za-z0-9]+#<tmp>#g; s# \([0-9.]+ms\)##g'; }
out() { norm > "$HERE/$1-output$SUF.txt"; }
export LOAD="file://$ROOT/acme-orders/server/bin/load.mts"
{ bash "$HERE/p01-registry.sh" "$N"; } 2>&1 | out 01-registry
rm -f "$HERE"/*-samples"$SUF".txt
for p in p02-logging p03-terminus p04-shutdown p06-adapters p07-request-cost p08-startup p09-build p11-choose; do
  [ -f "$HERE/$p.mts.txt" ] || continue
  rm -rf "$W/src" "$W/dist"; mkdir "$W/src"
  cp "$HERE/$p.mts.txt" "$W/src/${p#p}.mts"
  base=${p#p}
  (cd "$W" && node_modules/.bin/tsc -p tsconfig.build.json 2>&1 | head -5
   SAMPLES="$HERE/${base}-samples$SUF.txt" timeout 400 node "dist/${base}.mjs" 2>&1; echo "exit code $?") | out "$base"
done
{ bash "$HERE/p10-upgrade.sh" "$N"; } 2>&1 | out 10-upgrade
bash "$HERE/p16-reading.sh" 2>&1 | grep -v "^\[agent-proxy\]\|^- .*connect_rejected\|^If a host\|^Use the Read" | out 16-reading
echo "leftover processes (must print nothing):"
pgrep -f "$W/dist" || true
