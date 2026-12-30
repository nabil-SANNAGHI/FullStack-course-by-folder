#!/usr/bin/env bash
# Plan probes of Chapter 5.3 (scratch runs, NOT book examples). Usage, from the repository
# root:  bash examples/5.3/plan-probes/run-probes.sh [OUTDIR]   (default: this folder)
# It installs the pinned Nest packages in a temporary folder (mktemp -d, removed on exit;
# nothing is added to any package.json), compiles the *.mts.txt sources there with tsc,
# runs each one under Node 26 and writes NN-name-output.txt files. Paths, pids, ports and
# timestamps are normalised. Run it twice and diff the outputs.
set -u
HERE=$(cd "$(dirname "$0")" && pwd)
OUT=$(cd "${1:-$HERE}" && pwd)
source /opt/nvm/nvm.sh >/dev/null 2>&1
nvm use 26 >/dev/null 2>&1
T=$(mktemp -d)
trap 'rm -rf "$T"' EXIT
norm() { sed -E "s#$T#<tmp>#g; s#\x1b\[[0-9;]*m##g; s#\[Nest\] [0-9]+ +- [0-9/:, ]+(AM|PM) +#[Nest] <pid> - <time> #; s/ \+[0-9]+ms$//"; }
cd "$T" && npm init -y >/dev/null
npm install --no-audit --no-fund --silent @nestjs/core@12.8.0 @nestjs/common@12.8.0 \
  @nestjs/platform-express@12.8.0 @nestjs/testing@12.8.0 reflect-metadata@0.2.2 \
  rxjs@7.8.2 typescript@6.0.3 @types/node@26.6.6 @types/express@5.0.6 tsx@4.23.15 2>/dev/null
mkdir probes && cd probes && mkdir src src-cjs
for f in "$HERE"/*.mts.txt; do b=$(basename "$f" .txt); cp "$f" "src/$b"; done
cp "$HERE/p01c-cjs-app.cts.txt" src-cjs/app.cts
cp "$HERE/tsconfig.probe.json" tsconfig.json
for n in build p02b std meta cjs cjs-verbatim; do cp "$HERE/tsconfig.$n.probe.json" "tsconfig.$n.json"; done
TSC="$T/node_modules/.bin/tsc"; TSX="$T/node_modules/.bin/tsx"

step() { echo "\$ $1"; }
{
  step "tsc -p tsconfig.json   # the repository's strict options + experimentalDecorators"
  "$TSC" -p tsconfig.json; echo "exit $?"
  step "tsc -p tsconfig.build.json   # emit .mjs"
  "$TSC" -p tsconfig.build.json; echo "exit $?"
  step "node dist/p01-app.mjs"
  node dist/p01-app.mjs 2>&1 | norm | head -3
  step "grep design:paramtypes dist/p01-hello.controller.mjs"
  grep -n "design:paramtypes" dist/p01-hello.controller.mjs
  step "node src/p01-app.mts   # Node type stripping"
  node src/p01-app.mts 2>&1 | norm | sed -n 1,5p; echo "exit ${PIPESTATUS[0]}"
  step "node src/p01d-param-property.mts   # a parameter property, no decorator"
  node src/p01d-param-property.mts 2>&1 | norm | grep -E "Error|ERR_" | head -3
  step "node src/p01-greeting.service.mts"
  node src/p01-greeting.service.mts 2>&1 | norm | sed -n 1,5p
  # tsx variants run in their own folders, with the Nest logger on to show the cause
  for v in a b c; do
    rm -rf "tsx-$v"; mkdir -p "tsx-$v/src"; cp src/p01-*.mts "tsx-$v/src/"
    sed -i 's/logger: false/logger: ["error"]/' "tsx-$v/src/p01-app.mts"
  done
  cp tsconfig.json tsx-b/tsconfig.json; cp tsconfig.json tsx-c/tsconfig.json
  sed -i 's/import { Controller, Get } from/import { Controller, Get, Inject } from/; s/constructor(greeting: GreetingService)/constructor(@Inject(GreetingService) greeting: GreetingService)/' tsx-c/src/p01-hello.controller.mts
  step "tsx src/p01-app.mts   # tsx 4.23.15, no tsconfig"
  (cd tsx-a && NO_COLOR=1 "$TSX" src/p01-app.mts 2>&1 | norm | sed -n 1,6p)
  step "tsx src/p01-app.mts   # tsconfig with experimentalDecorators + emitDecoratorMetadata"
  (cd tsx-b && NO_COLOR=1 "$TSX" src/p01-app.mts 2>&1 | norm | sed -n 1,2p | cut -c1-120; NO_COLOR=1 "$TSX" src/p01-app.mts 2>&1 | norm | tail -1)
  step "tsx src/p01-app.mts   # same, plus @Inject(GreetingService) on the parameter"
  (cd tsx-c && "$TSX" src/p01-app.mts 2>&1 | norm | head -2)
  step "tsc -p tsconfig.std.json   # no experimentalDecorators (standard decorators)"
  "$TSC" -p tsconfig.std.json 2>&1 | cut -c1-200; echo "exit ${PIPESTATUS[0]}"
  step "tsc -p tsconfig.meta.json   # emitDecoratorMetadata without experimentalDecorators"
  "$TSC" -p tsconfig.meta.json 2>&1 | cut -c1-200
  step "tsc -p tsconfig.p02b.json   # interface imported without import type"
  "$TSC" -p tsconfig.p02b.json 2>&1 | cut -c1-200; echo "exit ${PIPESTATUS[0]}"
  step "tsc -p tsconfig.cjs-verbatim.json   # a .cts file under verbatimModuleSyntax"
  "$TSC" -p tsconfig.cjs-verbatim.json 2>&1 | cut -c1-200 | head -2; echo "exit ${PIPESTATUS[0]}"
  step "tsc -p tsconfig.cjs.json && node dist-cjs/app.cjs   # CommonJS, require() of ESM-only Nest"
  "$TSC" -p tsconfig.cjs.json; echo "tsc exit $?"; node dist-cjs/app.cjs 2>&1 | head -3
} > "$OUT/01-build-output.txt" 2>&1
sed -i -E "s#$T#<tmp>#g" "$OUT/01-build-output.txt"

run() { # name, label
  node "dist/$1.mjs" 2>&1 | norm > "$OUT/$2-output.txt"; echo "exit ${PIPESTATUS[0]}" >> "$OUT/$2-output.txt"
}
run p02-di-types 02-di-types
run p02d-import-type 02d-import-type
run p02f-missing-injectable 02f-missing-injectable
NO_COLOR=1 node dist/p02g-boot-error-default.mjs 2>&1 | norm | cut -c1-150 | sed -n 1,2p > "$OUT/02g-boot-error-default-output.txt"
NO_COLOR=1 node dist/p02g-boot-error-default.mjs 2>&1 | norm | grep -E "^(exit event|caught|after)" >> "$OUT/02g-boot-error-default-output.txt"
echo "exit ${PIPESTATUS[0]}" >> "$OUT/02g-boot-error-default-output.txt"
run p03-custom-providers 03-custom-providers
run p04-modules 04-modules
run p04b-dynamic-modules 04b-dynamic-modules
run p05-scopes 05-scopes
NO_COLOR=1 node dist/p05b-abort-on-error.mjs 2>&1 | norm | cut -c1-150 | sed -n 1,2p > "$OUT/05b-abort-on-error-output.txt"
echo "exit ${PIPESTATUS[0]}" >> "$OUT/05b-abort-on-error-output.txt"
run p06-circular 06-circular
node dist/p06b-class-typed-cycle.mjs 2>&1 | norm | sed -n 1,5p > "$OUT/06b-class-typed-cycle-output.txt"
echo "exit ${PIPESTATUS[0]}" >> "$OUT/06b-class-typed-cycle-output.txt"
run p06c-forwardref-class 06c-forwardref-class
run p07-lifecycle 07-lifecycle
run p07c-failing-init 07c-failing-init
run p01e-no-reflect-import 01e-no-reflect-import
timeout 20 node dist/p07b-signal.mjs 2>&1 | norm > "$OUT/07b-signal-output.txt"
echo "exit ${PIPESTATUS[0]}" >> "$OUT/07b-signal-output.txt"
run p08-testing 08-testing
run p09-adapter 09-adapter
run p09b-versions 09b-versions
cp "$HERE/p11-mutation-tooling.mjs.txt" p11.mjs
NODE_NO_WARNINGS=1 node p11.mjs 2>&1 | norm > "$OUT/11-mutation-tooling-output.txt"
echo "exit ${PIPESTATUS[0]}" >> "$OUT/11-mutation-tooling-output.txt"
NO_COLOR=1 node dist/p09c-default-log.mjs 2>&1 | norm > "$OUT/09c-default-log-output.txt"
echo "exit ${PIPESTATUS[0]}" >> "$OUT/09c-default-log-output.txt"
