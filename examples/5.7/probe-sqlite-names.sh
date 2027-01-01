#!/usr/bin/env bash
# file: examples/5.7/probe-sqlite-names.sh
# What the Chapter 5.7 version box of Section 5.7.5 states about node:sqlite, read by a
# run: the two names are one object, importing `Database` fails to compile against
# @types/node, no warning on import, and three lines of the Node v26.14.0 pages (needs
# the network). A temporary folder holds the compile check and is removed on exit.
# Run from the repository root; probe-sqlite-adapter.sh saves its output twice.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
ROOT=$(pwd)
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
echo "\$ bash examples/5.7/probe-sqlite-names.sh"
echo "node $(node -v), sqlite $(node -p process.versions.sqlite), @types/node $(node -p "require('$ROOT/node_modules/@types/node/package.json').version")"
node --input-type=module -e '
  import * as m from "node:sqlite";
  console.log("Database === DatabaseSync:", m.Database === m.DatabaseSync);
  console.log("Statement === StatementSync:", m.Statement === m.StatementSync);' 2>&1
node --input-type=module -e 'import "node:sqlite"' 2>&1 | wc -l \
  | sed 's/^/warning lines on import: /'
mkdir "$T/src" && ln -s "$ROOT/node_modules" "$T/node_modules"
cp "$ROOT/examples/5.7/plan-probes/tsconfig.probe.json.txt" "$T/tsconfig.json"
printf 'import { Database } from "node:sqlite";\nexport const db = new Database(":memory:");\n' \
  > "$T/src/names.mts"
( cd "$T" && node_modules/.bin/tsc -p tsconfig.json 2>&1 | fold -s -w 86 | sed 's/ *$//; s/^/tsc: /' )
curl -s -m 30 -o "$T/sqlite.md" https://nodejs.org/docs/v26.14.0/api/sqlite.md
curl -s -m 30 -o "$T/dep.md" https://nodejs.org/docs/v26.14.0/api/deprecations.md
grep -m1 '^> Stability' "$T/sqlite.md" | sed 's/^/sqlite.md: /'
grep -m1 'is a deprecated alias for `Database`' "$T/sqlite.md" | sed 's/^/sqlite.md: /'
grep -E '^### DEP021[01]' "$T/dep.md" | sed 's/^/deprecations.md: /'
