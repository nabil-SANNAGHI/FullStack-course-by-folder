#!/usr/bin/env bash
# Plan probes of Chapter 5.6 (scratch runs, NOT book examples). Usage, from the repository
# root:  bash examples/5.6/plan-probes/run-probes.sh [OUTDIR]   (default: this folder)
# Installs the pinned packages in a temporary folder (mktemp -d, removed on exit; nothing
# is added to any package.json): @nestjs/* 12.8.0, @nestjs/config 12.1.2, nestjs-cls 7.1.0,
# reflect-metadata 0.2.2, rxjs 7.8.2, typescript 6.0.3, @types/node 26.6.6,
# @types/express 5.0.6, zod 4.6.7. Compiles the *.mts.txt sources with tsc (the repository's
# strict options plus the two decorator flags), runs each under Node 26 and writes
# NN-name-output.txt. Every server listens on port 0. p07 (timing) prints numbers of one run
# on this machine: it is not compared between runs; every other output is run twice and diffed.
# Then the lab prototype (lab-prototype/apply-and-run.sh, on a COPY of acme-orders) runs and
# prints its test summaries to 12-lab-prototype-output.txt. mutants.sh is run separately.
set -u
HERE=$(cd "$(dirname "$0")" && pwd)
ROOT=$(cd "$HERE/../../.." && pwd)
OUT=$(cd "${1:-$HERE}" && pwd)
source /opt/nvm/nvm.sh >/dev/null 2>&1
nvm use 26 >/dev/null 2>&1
T=$(mktemp -d)
trap 'rm -rf "$T"' EXIT
cd "$T" && npm init -y >/dev/null
npm install --no-audit --no-fund --silent @nestjs/core@12.8.0 @nestjs/common@12.8.0 \
  @nestjs/platform-express@12.8.0 @nestjs/testing@12.8.0 @nestjs/config@12.1.2 \
  nestjs-cls@7.1.0 reflect-metadata@0.2.2 rxjs@7.8.2 typescript@6.0.3 @types/node@26.6.6 \
  @types/express@5.0.6 zod@4.6.7 2>/dev/null
mkdir src
for f in "$HERE"/*.mts.txt; do b=$(basename "$f" .txt); cp "$f" "src/$b"; done
cp "$HERE/tsconfig.probe.json.txt" tsconfig.json
cp "$HERE/tsconfig.build.probe.json.txt" tsconfig.build.json
ver() { node -p "require('./node_modules/$1/package.json').version"; }
echo "versions: $(node -v) tsc $(node_modules/.bin/tsc -v | cut -d' ' -f2)" \
  "nest $(ver @nestjs/core) config $(ver @nestjs/config) nestjs-cls $(ver nestjs-cls)" \
  "rxjs $(ver rxjs) express $(ver express) zod $(ver zod)" > "$OUT/00-versions-output.txt"
echo "@nestjs/config dependencies: $(node -p "Object.entries(require('./node_modules/@nestjs/config/package.json').dependencies).map(([k,v])=>k+' '+v).join(', ')")" >> "$OUT/00-versions-output.txt"
echo "@nestjs/config peerDependencies: $(node -p "Object.entries(require('./node_modules/@nestjs/config/package.json').peerDependencies).map(([k,v])=>k+' '+v).join(', ')")" >> "$OUT/00-versions-output.txt"
node_modules/.bin/tsc -p tsconfig.build.json > "$OUT/00-tsc-output.txt" 2>&1
echo "tsc exit $?" >> "$OUT/00-tsc-output.txt"
run() { # run NN NAME PROBE
  { echo "\$ node dist/$3.mjs"; REPO_ROOT="$ROOT" timeout 300 node "dist/$3.mjs" 2>&1; echo "exit $?"; } > "$OUT/$1-$2-output.txt"
}
run 01 config-basics p01-config-basics
run 02 config-validate p02-config-validate
run 03 config-registeras p03-config-registeras
run 04 config-expand p04-config-expand
run 05 scope-bubbling p05-scope-bubbling
run 06 als-vs-request p06-als-vs-request
run 07 scope-cost p07-scope-cost
run 08 tenant-resolution p08-tenant-resolution
run 09 tenant-store p09-tenant-store
run 10 per-tenant-config p10-per-tenant-config
run 11 nestjs-cls p11-nestjs-cls
cd "$ROOT" && bash "$HERE/lab-prototype/apply-and-run.sh" > "$OUT/12-lab-prototype-output.txt" 2>&1
echo "pgrep (must print nothing):"; pgrep -f '^[^ ]*node .*(dist/p[0-9]|api-nest/dist)' || true
