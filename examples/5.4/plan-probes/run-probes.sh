#!/usr/bin/env bash
# Plan probes of Chapter 5.4 (scratch runs, NOT book examples). Usage, from the repository
# root:  bash examples/5.4/plan-probes/run-probes.sh [OUTDIR]   (default: this folder)
# Installs the pinned packages in a temporary folder (mktemp -d, removed on exit; nothing is
# added to any package.json): @nestjs/* 12.8.0 (and @nestjs/mapped-types 12.0.2),
# reflect-metadata 0.2.2, rxjs 7.8.2, typescript 6.0.3, @types/node 26.6.6, @types/express
# 5.0.6, zod 4.6.7, class-validator 0.15.1, class-transformer 0.5.1. Compiles the *.mts.txt
# sources with tsc (the repository's strict options plus the two decorator flags), runs each
# one under Node 26 and writes NN-name-output.txt. Every server listens on port 0. Pids,
# colours and timestamps of the Nest logger are normalised. Run twice and diff.
set -u
HERE=$(cd "$(dirname "$0")" && pwd)
OUT=$(cd "${1:-$HERE}" && pwd)
source /opt/nvm/nvm.sh >/dev/null 2>&1
nvm use 26 >/dev/null 2>&1
T=$(mktemp -d)
trap 'rm -rf "$T"' EXIT
norm() { sed -E "s#$T#<tmp>#g; s#\x1b\[[0-9;]*m##g; s#\[Nest\] [0-9]+ +- [0-9/:, ]+(AM|PM) +#[Nest] <pid> - <time> #"; }
cd "$T" && npm init -y >/dev/null
npm install --no-audit --no-fund --silent @nestjs/core@12.8.0 @nestjs/common@12.8.0 \
  @nestjs/platform-express@12.8.0 @nestjs/testing@12.8.0 @nestjs/mapped-types@12.0.2 \
  reflect-metadata@0.2.2 rxjs@7.8.2 typescript@6.0.3 @types/node@26.6.6 \
  @types/express@5.0.6 zod@4.6.7 class-validator@0.15.1 class-transformer@0.5.1 2>/dev/null
mkdir src
for f in "$HERE"/*.mts.txt; do b=$(basename "$f" .txt); cp "$f" "src/$b"; done
cp "$HERE/tsconfig.probe.json.txt" tsconfig.json
cp "$HERE/tsconfig.build.probe.json.txt" tsconfig.build.json
echo "versions: $(node -v) tsc $(node_modules/.bin/tsc -v | cut -d' ' -f2)" \
  "nest $(node -p "require('./node_modules/@nestjs/core/package.json').version")" \
  "class-validator $(node -p "require('./node_modules/class-validator/package.json').version")" \
  "class-transformer $(node -p "require('./node_modules/class-transformer/package.json').version")" \
  "zod $(node -p "require('./node_modules/zod/package.json').version")" > "$OUT/00-versions-output.txt"
node_modules/.bin/tsc -p tsconfig.build.json > "$OUT/00-tsc-output.txt" 2>&1
echo "tsc exit $?" >> "$OUT/00-tsc-output.txt"
run() { # run NN NAME [PROBE...]
  local n=$1 name=$2; shift 2
  { for p in "$@"; do echo "\$ node dist/$p.mjs"; timeout 40 node "dist/$p.mjs" 2>&1 | norm; echo "exit ${PIPESTATUS[0]}"; done; } \
    > "$OUT/$n-$name-output.txt"
}
run 01 basics p01-basics p01b-paths
run 02 params p02-params
run 03 res p03-res
run 04 stream p04-stream p04b-streaming-body
run 05 standard-schema p05-standard-schema p05b-error-shape
run 06 class-validator p06-class-validator p06b-import-type
run 07 parse-pipes p07-parse-pipes
run 08 serialize p08-serialize
run 09 versioning-mapped p09-versioning-mapped
run 12 router-settings p12-router-settings
run 13 body-limit p13-body-limit
echo "pgrep (must print nothing):"; pgrep -f '^[^ ]*node .*dist/p[0-9]' || true
