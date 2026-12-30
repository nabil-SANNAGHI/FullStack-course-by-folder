#!/usr/bin/env bash
# file: examples/5.7/probe-versions.sh
# Prints the versions named in the Chapter 5.7 version box, read from the repository's
# own node_modules, and what Node 26 does with `node:sqlite` (built in: nothing is
# installed and no package.json changes, D281). The stability line is the first
# `Stability:` line of the Node page for this release.
# Run from the repository root:
#   timeout 90 bash examples/5.7/probe-versions.sh > examples/5.7/probe-versions-output.txt
#   (and again to probe-versions-output-run1.txt; the two files must be equal)
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
ROOT=$(pwd)
echo "node $(node -v)"
for name in typescript @types/node @nestjs/core @nestjs/common @nestjs/testing \
    reflect-metadata rxjs zod; do
  echo "$name $(node -p "require('$ROOT/node_modules/$name/package.json').version")"
done
WARN=$(node --input-type=module -e \
  'const m = await import("node:sqlite"); console.log(process.versions.sqlite)' \
  2>&1 >/dev/null | wc -l)
echo "sqlite $(node --input-type=module -e \
  'await import("node:sqlite"); console.log(process.versions.sqlite)')"
echo "node:sqlite import, stderr lines: $WARN"
PAGE=https://nodejs.org/docs/v26.14.0/api/sqlite.md
CODE=$(curl -s -m 30 -o /dev/null -w "%{http_code}" $PAGE)
echo "docs page status: $CODE"
curl -s -m 30 $PAGE | grep -m1 "^> Stability:"
