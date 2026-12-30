#!/usr/bin/env bash
# Throwaway lab prototype behind the numbers of course/plans/chapter-5.6.md "Lab". Usage,
# from the repository root:  bash examples/5.6/plan-probes/lab-prototype/apply-and-run.sh
# Copies the parts of acme-orders/ that api-nest needs into a mktemp folder (removed on
# exit; the live tree is not touched), builds a node_modules of symlinks to the live one
# plus a real @nestjs/config 12.1.2 (acme-orders/package.json does not list it yet),
# overlays every *.mts.txt of this folder (path kept, ".txt" dropped), type-checks and
# builds api-nest, and prints test summaries. These files are NOT lab code.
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
# node_modules: symlinks to the live packages; @nestjs gets @nestjs/config from the root
mkdir -p "$T/node_modules/@nestjs"
for e in "$ROOT"/acme-orders/node_modules/* "$ROOT"/acme-orders/node_modules/.bin; do
  n=$(basename "$e"); [ "$n" = "@nestjs" ] || ln -s "$e" "$T/node_modules/$n"
done
for e in "$ROOT"/acme-orders/node_modules/@nestjs/*; do ln -s "$e" "$T/node_modules/@nestjs/$(basename "$e")"; done
for p in @nestjs/config dotenv dotenv-expand es-toolkit @standard-schema/spec; do
  mkdir -p "$T/node_modules/$(dirname "$p")"
  rm -rf "$T/node_modules/$p"
  cp -r "$ROOT/node_modules/$p" "$T/node_modules/$p"
done
(cd "$HERE" && find . -name '*.mts.txt') | while read -r f; do
  mkdir -p "$T/$(dirname "$f")"; cp "$HERE/$f" "$T/${f%.txt}"
done
cd "$T"
summary() { grep -E '^ℹ (tests|pass|fail|skipped)' | tr '\n' ' '; echo; }
echo "typecheck api-nest: $(node_modules/.bin/tsc -p api-nest/tsconfig.json 2>&1 | wc -l) lines of errors"
node_modules/.bin/tsc -p api-nest/tsconfig.json 2>&1 | head -20
node_modules/.bin/tsc -p api-nest/tsconfig.build.json --noCheck
echo "all Nest tests:"
node --test "api-nest/dist/api-nest/**/*.test.mjs" 2>&1 | tee "$T/nest.log" | summary
grep -E "^ *✖" "$T/nest.log" | sort | uniq | head -60
echo "shared suite against the Part 04 server and the Express app (unchanged counts):"
node --test server/test/contract.test.mts 2>&1 | summary
node --test api-express/test/contract.test.mts 2>&1 | summary
echo "leftover processes (must print nothing):"; pgrep -f "node .*$T" || true
[ -z "${KEEP:-}" ] || echo "KEPT $T"
