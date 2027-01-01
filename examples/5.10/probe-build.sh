#!/usr/bin/env bash
# file: examples/5.10/probe-build.sh
# WARNING: this script overwrites the saved outputs of its examples (and the -run1
# twins) in examples/5.10; run it to re-save them, then read `git diff`.
# Runs build (Section 5.10.8) twice and diffs the runs, then reads the production
# dependencies of a COPY of acme-orders/package.json and package-lock.json in a
# mktemp folder (npm ci --dry-run installs nothing). After Lab B moves
# @nestjs/microservices to dependencies, a re-run prints the new declaration.
# Run from the repository root. No port, no clock wait; the copy is removed at the end.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.10
root=$PWD
T=$(mktemp -d)
trap 'rm -rf "$T"' EXIT
cp acme-orders/package.json acme-orders/package-lock.json "$T/"
for r in "" "-run1"; do
  { echo "\$ node scripts/run-nest-example.mjs examples/5.10/build.mts"
    timeout 120 node scripts/run-nest-example.mjs examples/5.10/build.mts 2>&1
  } > $out/build-output$r.txt
  { echo "\$ npm pkg get devDependencies.@nestjs/microservices dependencies.@nestjs/microservices"
    (cd "$T" && npm pkg get devDependencies.@nestjs/microservices \
      dependencies.@nestjs/microservices 2>&1)
    echo "\$ npm ci --omit=dev --dry-run | grep microservices"
    (cd "$T" && npm ci --omit=dev --dry-run --ignore-scripts --no-audit --no-fund 2>&1 \
      | grep microservices)
    echo "\$ grep -rl \"@nestjs/microservices\" acme-orders/api-nest/src"
    (cd "$root" && grep -rl "@nestjs/microservices" acme-orders/api-nest/src | sort)
  } > $out/build-deps-output$r.txt
done
diff $out/build-output.txt $out/build-output-run1.txt \
  && diff $out/build-deps-output.txt $out/build-deps-output-run1.txt \
  && echo "build: two runs identical" || echo "build: runs differ (above)"
pgrep -f '^[^ ]*node .*examples/dist/5.10/' || true
