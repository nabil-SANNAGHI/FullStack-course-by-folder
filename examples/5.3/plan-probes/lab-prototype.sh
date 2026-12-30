#!/usr/bin/env bash
# Lab prototype of Chapter 5.3 (a throwaway: NOT lab code). Usage, from the repository
# root:  bash examples/5.3/plan-probes/lab-prototype.sh [OUTFILE]
# Copies acme-orders (without node_modules, web, web-next, dist) into a temporary folder,
# adds a prototype api-nest/ from lab-prototype/*.txt, installs the pinned packages next to
# it, and runs: typecheck, build with and without --noCheck, the compiled node:test run,
# Nest hosted by startApp through the createServer seam, and the lifecycle hooks there.
# Also an `npm install --dry-run` in the real acme-orders (changes nothing).
set -u
HERE=$(cd "$(dirname "$0")" && pwd)
REPO=$(cd "$HERE/../../.." && pwd)
OUT=${1:-$HERE/12-lab-prototype-output.txt}
source /opt/nvm/nvm.sh >/dev/null 2>&1
nvm use 26 >/dev/null 2>&1
T=$(mktemp -d)
trap 'rm -rf "$T"' EXIT
{
  echo '$ (cd acme-orders && npm install --dry-run --save-exact @nestjs/common@12.8.0 ...)'
  (cd "$REPO/acme-orders" && npm install --dry-run --no-audit --no-fund --ignore-scripts \
    --save-exact @nestjs/common@12.8.0 @nestjs/core@12.8.0 @nestjs/platform-express@12.8.0 \
    reflect-metadata@0.2.2 rxjs@7.8.2 @nestjs/testing@12.8.0 2>&1 \
    | grep -E "^(change|remove|added|up to date)" | sed -E 's/ in [0-9]+ms//')
  cd "$T" && npm init -y >/dev/null
  npm install --no-audit --no-fund --silent @nestjs/core@12.8.0 @nestjs/common@12.8.0 \
    @nestjs/platform-express@12.8.0 @nestjs/testing@12.8.0 reflect-metadata@0.2.2 \
    rxjs@7.8.2 typescript@6.0.3 @types/node@26.6.6 @types/express@5.0.6 zod@4.6.7 2>/dev/null
  mkdir acme && (cd "$REPO/acme-orders" && tar --exclude=node_modules --exclude=web-next \
    --exclude=dist --exclude=web -cf - .) | tar -xf - -C acme
  cd acme && mkdir api-nest
  (cd "$HERE/lab-prototype" && find . -type f -name "*.txt") | while read -r f; do
    mkdir -p "api-nest/$(dirname "$f")"; cp "$HERE/lab-prototype/$f" "api-nest/${f%.txt}"
  done
  TSC="$T/node_modules/.bin/tsc"
  echo '$ tsc -p api-nest   # typecheck (noEmit)'; "$TSC" -p api-nest; echo "exit $?"
  echo '$ tsc -p api-nest/tsconfig.build.json   # emit, with type checking'
  "$TSC" -p api-nest/tsconfig.build.json > build.log 2>&1; echo "exit $?"
  echo "error lines: $(grep -c 'error TS' build.log)"
  echo "distinct codes: $(grep -o 'error TS[0-9]*' build.log | sort -u | tr '\n' ' ')"
  echo "files named: $(grep -o '^[^(]*' build.log | sort -u | wc -l)"
  rm -rf api-nest/dist
  echo '$ tsc -p api-nest/tsconfig.build.json --noCheck'; "$TSC" -p api-nest/tsconfig.build.json --noCheck; echo "exit $?"
  echo '$ ls api-nest/dist'; ls api-nest/dist
  echo '$ node --test "api-nest/dist/api-nest/**/*.test.mjs"'
  node --enable-source-maps --test "api-nest/dist/api-nest/**/*.test.mjs" 2>&1 | grep -E "^(✔|✖|ℹ (tests|pass|fail))" | sed -E 's/ \([0-9.]+ms\)//'
  for flag in "" "--enable-source-maps"; do
    echo "\$ node $flag api-nest/dist/api-nest/bin/boom.mjs   # a throw, with and without maps"
    node $flag api-nest/dist/api-nest/bin/boom.mjs 2>&1 | sed -n '1p;5,6p' | sed -E "s#file://$T#<tmp>#; s#$T#<tmp>#"
  done
  echo '$ node api-nest/dist/api-nest/bin/proto.mjs nest   # Nest hosted by startApp'
  timeout 30 node api-nest/dist/api-nest/bin/proto.mjs nest 2>&1 | cut -c1-110
  for m in plain close; do
    echo "\$ node api-nest/dist/api-nest/bin/seam.mjs $m"
    timeout 30 node api-nest/dist/api-nest/bin/seam.mjs $m 2>&1 | cut -c1-200
  done
} > "$OUT" 2>&1
