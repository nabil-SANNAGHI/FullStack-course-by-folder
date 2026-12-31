#!/usr/bin/env bash
# Runs every Chapter 5.9 plan probe and saves the output next to this file. Everything
# happens in mktemp folders (the pinned packages are installed there, never in the
# repository); redis-server is started on a free port by this script and stopped by its pid
# at the end; no other process is touched. No port or pid reaches an output file.
# Usage, from the repository root:
#   bash examples/5.9/plan-probes/run-probes.sh [suffix]      (suffix "-run1" for the twin)
set -u
HERE=$(cd "$(dirname "$0")" && pwd)
SUF=${1:-}
source /opt/nvm/nvm.sh >/dev/null 2>&1; nvm use 26 >/dev/null 2>&1
source "$HERE/redis-throwaway.sh"
N=${NM:-}; OWN=""
if [ -z "$N" ]; then N=$(bash "$HERE/install-scratch.sh"); OWN=$N; fi
W=$(mktemp -d)
cleanup() { stop_redis; rm -rf "$W"; [ -z "$OWN" ] || rm -rf "$OWN"; }
trap cleanup EXIT
start_redis
ln -s "$N/node_modules" "$W/node_modules"
cp "$HERE/tsconfig.probe.json.txt" "$W/tsconfig.json"
cp "$HERE/tsconfig.build.probe.json.txt" "$W/tsconfig.build.json"
# strip what varies between runs: durations and temporary folder names
norm() { sed -E 's#/tmp/tmp\.[A-Za-z0-9]+#<tmp>#g; s# \([0-9.]+ms\)##g'; }
out() { norm > "$HERE/$1-output$SUF.txt"; }
{ echo "redis-server $(redis-server --version | grep -oE 'v=[0-9.]+')"; bash "$HERE/p01-registry.sh" "$N"; } 2>&1 | out 01-registry
for p in p02-tcp-roundtrip p03-patterns p04-errors-timeouts p05-context p06-hybrid \
         p07-health-status p08-redis-transport p09-testing p11-two-processes; do
  [ -f "$HERE/$p.mts.txt" ] || continue
  rm -rf "$W/src" "$W/dist"; mkdir "$W/src"
  cp "$HERE/$p.mts.txt" "$W/src/${p#p}.mts"
  (cd "$W" && node_modules/.bin/tsc -p tsconfig.build.json 2>&1 | head -5
   REDIS_PORT=$REDIS_PORT timeout 150 node "dist/${p#p}.mjs" 2>&1; echo "exit code $?") | out "${p#p}"
done
bash "$HERE/p10-reading.sh" 2>&1 | grep -v "^\[agent-proxy\]\|^- .*connect_rejected\|^If a host\|^Use the Read" | out 10-reading
echo "leftover processes (must print nothing):"
pgrep -f "redis-server.*$REDIS_PORT" | grep -v "^$REDIS_PID$" || true
