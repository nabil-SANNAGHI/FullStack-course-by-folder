#!/usr/bin/env bash
# Throwaway lab prototype behind the numbers of course/plans/chapter-5.7.md "Lab". Usage,
# from the repository root:  bash examples/5.7/plan-probes/lab-prototype/apply-and-run.sh
# Copies the parts of acme-orders/ that api-nest needs into a mktemp folder (removed on
# exit; the live tree is not touched), links its node_modules to the live one, overlays
# every *.mts.txt of this folder (path kept, ".txt" dropped), deletes the files listed in
# removed.txt, type-checks and builds api-nest, and prints test summaries. These files
# are NOT lab code: the section writers write the lab afresh.
# OLD_TESTS=1 keeps the live tests instead (the "before the edits" count of the plan).
set -u
HERE=$(cd "$(dirname "$0")" && pwd)
ROOT=$(cd "$HERE/../../../.." && pwd)
source /opt/nvm/nvm.sh >/dev/null 2>&1
nvm use 26 >/dev/null 2>&1
T=$(mktemp -d)
trap '[ -n "${KEEP:-}" ] || rm -rf "$T"' EXIT
for d in src server api-express api-contract api-nest; do cp -r "$ROOT/acme-orders/$d" "$T/$d"; done
rm -rf "$T/api-nest/dist"
cp "$ROOT/acme-orders/package.json" "$ROOT/acme-orders/tsconfig.json" "$T/"
mkdir -p "$T/node_modules"
for e in "$ROOT"/acme-orders/node_modules/* "$ROOT"/acme-orders/node_modules/.bin; do
  ln -s "$e" "$T/node_modules/$(basename "$e")"
done
if [ -n "${OLD_TESTS:-}" ]; then
  (cd "$HERE" && find . -name '*.mts.txt' -path './api-nest/src/*') | while read -r f; do
    mkdir -p "$T/$(dirname "$f")"; cp "$HERE/$f" "$T/${f%.txt}"
  done
else
  (cd "$HERE" && find . -name '*.mts.txt') | while read -r f; do
    mkdir -p "$T/$(dirname "$f")"; cp "$HERE/$f" "$T/${f%.txt}"
  done
fi
while read -r f; do [ -z "$f" ] || rm -f "$T/$f"; done < "$HERE/removed.txt"
cd "$T"
summary() { grep -E '^ℹ (tests|pass|fail|skipped)' | tr '\n' ' '; echo; }
echo "typecheck api-nest: $(node_modules/.bin/tsc -p api-nest/tsconfig.json 2>&1 | wc -l) lines of errors"
node_modules/.bin/tsc -p api-nest/tsconfig.json 2>&1 | head -20
node_modules/.bin/tsc -p api-nest/tsconfig.build.json --noCheck
echo "all Nest tests:"
node --test "api-nest/dist/api-nest/**/*.test.mjs" 2>&1 | tee "$T/nest.log" | summary
grep -E "^ *✖" "$T/nest.log" | sort | uniq | head -80
echo "tests per file:"
for f in api-nest/dist/api-nest/test/*.test.mjs; do
  n=$(node --test "$f" 2>&1 | grep -E '^ℹ tests' | grep -oE '[0-9]+')
  echo "  $(basename "$f" .test.mjs) $n"
done
echo "shared suite against the Part 04 server and the Express app (unchanged counts):"
node --test server/test/contract.test.mts 2>&1 | summary
node --test api-express/test/contract.test.mts 2>&1 | summary
echo "leftover processes (must print nothing):"; pgrep -f "node .*$T" || true
[ -z "${KEEP:-}" ] || echo "KEPT $T"
