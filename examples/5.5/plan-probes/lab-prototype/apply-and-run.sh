#!/usr/bin/env bash
# Throwaway lab prototype behind the numbers of course/plans/chapter-5.5.md "Lab". Usage,
# from the repository root:  bash examples/5.5/plan-probes/lab-prototype/apply-and-run.sh
# Copies the parts of acme-orders/ that api-nest needs into a mktemp folder (removed on
# exit; the live tree is not touched), links node_modules, overlays every *.mts.txt of this
# folder (path kept, ".txt" dropped), type-checks and builds api-nest, and prints test
# summaries. These files are NOT lab code: the section writers write the lab afresh.
set -u
HERE=$(cd "$(dirname "$0")" && pwd)
ROOT=$(cd "$HERE/../../../.." && pwd)
source /opt/nvm/nvm.sh >/dev/null 2>&1
nvm use 26 >/dev/null 2>&1
T=$(mktemp -d)
trap 'rm -rf "$T"' EXIT
for d in src server api-express api-contract api-nest; do cp -r "$ROOT/acme-orders/$d" "$T/$d"; done
rm -rf "$T/api-nest/dist"
cp "$ROOT/acme-orders/package.json" "$ROOT/acme-orders/tsconfig.json" "$T/"
ln -s "$ROOT/acme-orders/node_modules" "$T/node_modules"
(cd "$HERE" && find . -name '*.mts.txt') | while read -r f; do
  mkdir -p "$T/$(dirname "$f")"; cp "$HERE/$f" "$T/${f%.txt}"
done
cd "$T"
summary() { grep -E '^ℹ (tests|pass|fail|skipped)' | tr '\n' ' '; echo; }
echo "typecheck api-nest: $(node_modules/.bin/tsc -p api-nest/tsconfig.json 2>&1 | wc -l) lines of errors"
node_modules/.bin/tsc -p api-nest/tsconfig.build.json --noCheck
echo "shared suite against Nest (29 registered: the 24 and 5 auth cases):"
node --test api-nest/dist/api-nest/test/contract.test.mjs 2>&1 | summary
echo "all Nest tests (the prototype-check file is one of them):"
node --test "api-nest/dist/api-nest/**/*.test.mjs" 2>&1 | summary
echo "shared suite against the Part 04 server and the Express app (unchanged counts):"
node --test server/test/contract.test.mts 2>&1 | summary
node --test api-express/test/contract.test.mts 2>&1 | summary
echo "prototype-check output (request ids, rows, timeout):"
node --test api-nest/dist/api-nest/test/proto-check.test.mjs 2>&1 | grep '^#' | sed -E 's/"time":"[^"]+",//g; s/"requestId":"[0-9a-f-]{36}"/"requestId":"<uuid>"/g; s#file://[^ ]*#<path>#g; s/"stack":"[^"]*"/"stack":"<cut>"/g; s/"ms":[0-9]+/"ms":<n>/g'
echo "wrong-method, unknown-path and probe-method answers (token 1 = Bearer tok-ana):"
node --test api-nest/dist/api-nest/test/proto-diff.test.mjs 2>&1 | grep '^#'
echo "leftover processes (must print nothing):"; pgrep -f "node .*$T" || true
