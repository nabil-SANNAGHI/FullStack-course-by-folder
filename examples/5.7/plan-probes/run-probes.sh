#!/usr/bin/env bash
# Plan probes of Chapter 5.7 (scratch runs, NOT book examples). Usage, from the repository
# root:  bash examples/5.7/plan-probes/run-probes.sh [OUTDIR]   (default: this folder)
# Nothing is installed: the probes use the repository's own node_modules (symlinked into a
# mktemp folder removed on exit) and the registry is only READ (`npm view`; `npm pack`
# tarballs are unpacked in a mktemp folder and never run). Compiles the p0N *.mts.txt
# sources with tsc (the repository's strict options plus the two decorator flags), runs each
# under Node 26 and writes NN-name-output.txt. P5 compiles a file that must FAIL. P8 to
# P10 run the lab prototype on a COPY of acme-orders (apply-and-run.sh, variant script);
# mutants.sh (P11) is run separately: it takes about ten minutes.
set -u
HERE=$(cd "$(dirname "$0")" && pwd)
ROOT=$(cd "$HERE/../../.." && pwd)
OUT=$(cd "${1:-$HERE}" && pwd)
source /opt/nvm/nvm.sh >/dev/null 2>&1
nvm use 26 >/dev/null 2>&1
T=$(mktemp -d)
trap 'rm -rf "$T"' EXIT
cd "$T" && mkdir src && ln -s "$ROOT/node_modules" node_modules
for f in "$HERE"/p0[1-4]-*.mts.txt; do b=$(basename "$f" .txt); cp "$f" "src/${b#p}"; done
cp "$HERE/tsconfig.probe.json.txt" tsconfig.json
cp "$HERE/tsconfig.build.probe.json.txt" tsconfig.build.json
ver() { node -p "require('./node_modules/$1/package.json').version"; }
echo "versions: $(node -v) tsc $(node_modules/.bin/tsc -v | cut -d' ' -f2) sqlite $(node -p process.versions.sqlite)" \
  "nest $(ver @nestjs/core) rxjs $(ver rxjs) @types/node $(ver @types/node) zod $(ver zod)" > "$OUT/00-versions-output.txt"
node_modules/.bin/tsc -p tsconfig.build.json > "$OUT/00-tsc-output.txt" 2>&1
echo "tsc exit $?" >> "$OUT/00-tsc-output.txt"
run() { # run NN NAME PROBE
  { echo "\$ node dist/$3.mjs"; timeout 300 node "dist/$3.mjs" 2>&1; echo "exit $?"; } > "$OUT/$1-$2-output.txt"
}
run 01 sqlite-basics 01-sqlite-basics
run 02 sqlite-transactions 02-sqlite-transactions
run 03 sqlite-errors 03-sqlite-errors
run 04 sqlite-mapping 04-sqlite-mapping
{ cd "$T" && rm -rf src && mkdir src && cp "$HERE/p05-types-database.mts.txt" src/p05-types-database.mts
  echo "\$ tsc -p tsconfig.json   (expected to fail)"; node_modules/.bin/tsc -p tsconfig.json 2>&1; echo "tsc exit $?"; } > "$OUT/05-types-database-output.txt"
bash "$HERE/p06-orm-registry.sh" > "$OUT/06-orm-registry-output.txt" 2>&1
bash "$HERE/p07-reading.sh" 2>/dev/null > "$OUT/07-reading-output.txt"
cd "$ROOT"
OLD_TESTS=1 bash "$HERE/lab-prototype/apply-and-run.sh" > "$OUT/08-lab-old-tests-output.txt" 2>&1
bash "$HERE/lab-prototype/apply-and-run.sh" > "$OUT/09-lab-prototype-output.txt" 2>&1
bash "$HERE/lab-prototype/variant-transactional-create.sh" > "$OUT/10-lab-variant-output.txt" 2>&1
bash "$HERE/lab-prototype/variant-leaky-cache.sh" > "$OUT/11-lab-leaky-cache-output.txt" 2>&1
# test timings differ per run: drop them so the files are byte-identical twice
sed -i -E 's/ \([0-9.]+ms\)//' "$OUT"/08-*-output.txt "$OUT"/10-*-output.txt "$OUT"/11-*-output.txt
echo "pgrep (must print nothing):"; pgrep -f '^[^ ]*node .*(dist/0[0-9]-|api-nest/dist)' || true
