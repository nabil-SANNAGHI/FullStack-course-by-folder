#!/usr/bin/env bash
# Throwaway lab prototype behind the numbers of course/plans/chapter-5.8.md "Lab". Usage,
# from the repository root:  NM=<scratch folder> bash examples/5.8/plan-probes/lab-prototype/apply-and-run.sh
# (NM is a folder with node_modules from install-scratch.sh; without it one is installed
# and removed on exit). Copies the parts of acme-orders/ that api-nest needs into a mktemp
# folder (removed on exit; the live tree is NOT touched), links node_modules to the
# scratch install, overlays every *.mts.txt of this folder (path kept, ".txt" dropped),
# type-checks and builds api-nest, and prints test summaries. These files are NOT lab code:
# the section writers write the lab afresh. KEEP=1 keeps the copy and prints its path.
set -u
HERE=$(cd "$(dirname "$0")" && pwd)
ROOT=$(cd "$HERE/../../../.." && pwd)
source /opt/nvm/nvm.sh >/dev/null 2>&1
nvm use 26 >/dev/null 2>&1
OWN=""
if [ -z "${NM:-}" ]; then NM=$(bash "$ROOT/examples/5.8/plan-probes/install-scratch.sh"); OWN=$NM; fi
T=$(mktemp -d)
trap '[ -n "${KEEP:-}" ] || rm -rf "$T"; [ -z "$OWN" ] || rm -rf "$OWN"' EXIT
for d in src server api-express api-contract api-nest; do cp -r "$ROOT/acme-orders/$d" "$T/$d"; done
rm -rf "$T/api-nest/dist"
cp "$ROOT/acme-orders/package.json" "$ROOT/acme-orders/tsconfig.json" "$T/"
ln -s "$NM/node_modules" "$T/node_modules"
(cd "$HERE" && find . -name '*.mts.txt') | while read -r f; do
  mkdir -p "$T/$(dirname "$f")"; cp "$HERE/$f" "$T/${f%.txt}"
done
cd "$T"
summary() { grep -E '^ℹ (tests|pass|fail|skipped)' | tr '\n' ' '; echo; }
echo "typecheck api-nest: $(node_modules/.bin/tsc -p api-nest/tsconfig.json 2>&1 | wc -l) lines of errors"
node_modules/.bin/tsc -p api-nest/tsconfig.json 2>&1 | head -${HEAD:-30}
node_modules/.bin/tsc -p api-nest/tsconfig.build.json --noCheck
echo "all Nest tests:"
timeout -k 5 600 node --test --test-timeout=60000 "api-nest/dist/api-nest/**/*.test.mjs" 2>&1 | tee "$T/nest.log" | summary
grep -E "^ *✖" "$T/nest.log" | sort | uniq | head -60
echo "tests per file (new and changed files):"
for f in api-nest/dist/api-nest/test/{memory-queue,job-lock,nightly-export,order-stored,imports,jobs-shutdown,app-module,orders-service}.test.mjs; do
  [ -f "$f" ] || continue
  n=$(timeout -k 5 120 node --test --test-timeout=60000 "$f" 2>&1 | grep -E '^ℹ tests' | grep -oE '[0-9]+')
  echo "  $(basename "$f" .test.mjs) $n"
done
echo "shared suite against the Part 04 server and the Express app (unchanged counts):"
node --test server/test/contract.test.mts 2>&1 | summary
node --test api-express/test/contract.test.mts 2>&1 | summary
echo "leftover processes (must print nothing):"; pgrep -f "node .*$T" || true
[ -z "${KEEP:-}" ] || echo "KEPT $T"
