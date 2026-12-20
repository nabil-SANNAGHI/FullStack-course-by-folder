#!/usr/bin/env bash
# file: examples/4.1/probe-lab-a.sh
# Runs the Section 4.1.10 lab. Part 1 works on a scratch copy of acme-orders without
# server/ and the two package.json edits; part 2 runs the real project. Repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
echo "node $(node -v)"
ROOT=$PWD
S=$(mktemp -d)
mkdir "$S/ao" && cd acme-orders
for f in $(ls -A | grep -v -e '^server$' -e '^node_modules$' -e '^dist$'); do
  cp -r "$f" "$S/ao/$f"; done
cd "$S/ao" && ln -s "$ROOT/acme-orders/node_modules" node_modules
rm -rf web-next/.next
sed -i 's/ && tsc -p server//; s/,server}/}/' package.json
tail_counts() { grep -E '^ℹ (tests|pass|fail) '; }
echo "== 1. before: typecheck and test"
npm run typecheck >"$S/typecheck.log" 2>&1; echo "typecheck exit $?"
npm test 2>&1 | tail_counts
echo "== 2. server/ added, glob NOT edited"
mkdir -p server/test
cp "$ROOT/acme-orders/server/tsconfig.json" server/
cp "$ROOT/acme-orders/server/test/core-import.test.mts" server/test/
npm test 2>&1 | tail_counts
echo "== 3. the two package.json edits"
cp package.json before.json
cp "$ROOT/acme-orders/package.json" package.json
diff <(grep -v test:compiled before.json) <(grep -v test:compiled package.json) \
  | grep '^[<>]' | cut -c1-96
npm run typecheck >"$S/typecheck.log" 2>&1; echo "typecheck exit $?"
npm test 2>&1 | tail_counts
echo "== 4. five spellings (node, then tsc -p server)"
try() {
  printf 'import { %s } from %s;\nconsole.log(typeof %s);\n' "$2" "$1" "$2" \
    > server/test/try.mts
  echo "-- import { $2 } from $1"
  node server/test/try.mts 2>&1 | grep -E '^function|Error' | head -1 | sed "s|$S|SCRATCH|g" | cut -c1-150
  npx tsc -p server >tsc.log 2>&1; echo "tsc exit $?"
  head -1 tsc.log | sed "s|$S|SCRATCH|g" | cut -c1-150
}
try '"acme-orders"' createPricer
try '"../../src/index.mts"' createPricer
try '"#lib/retry.mts"' retry
try '"acme-orders"' priceOrder
try '"acme-orders/src/lib/retry.mts"' retry
echo "== 5. real project (Lab B included)"
cd "$ROOT/acme-orders"
npm run typecheck >"$S/typecheck.log" 2>&1; echo "typecheck exit $?"
npm test 2>&1 | tail_counts
rm -rf "$S"
