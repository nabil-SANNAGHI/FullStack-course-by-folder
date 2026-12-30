#!/usr/bin/env bash
# file: examples/5.3/probe-versions.sh
# Prints the versions named in the Chapter 5.3 version box. The Nest packages are not
# in the repository yet (Section 5.3.3 adds them), so they are installed at the pinned
# versions in a mktemp -d folder that is removed on exit; the other rows are read from
# the repository's own node_modules. Nothing is added to any package.json.
# Run from the repository root:
#   timeout 240 bash examples/5.3/probe-versions.sh > examples/5.3/probe-versions-output.txt
#   (and again to probe-versions-output-run1.txt; the two files must be equal)
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
ROOT=$(pwd)
T=$(mktemp -d)
trap 'rm -rf "$T"' EXIT
echo "node $(node -v)"
for name in typescript tsx express zod; do
  echo "$name $(node -p "require('$ROOT/node_modules/$name/package.json').version")"
done
cd "$T" && npm init -y >/dev/null
npm install --no-audit --no-fund --silent @nestjs/core@12.8.0 @nestjs/common@12.8.0 \
  @nestjs/platform-express@12.8.0 @nestjs/testing@12.8.0 reflect-metadata@0.2.2 \
  rxjs@7.8.2 2>/dev/null
for name in @nestjs/core @nestjs/common @nestjs/platform-express @nestjs/testing \
    reflect-metadata rxjs express; do
  echo "$name $(node -p "require('./node_modules/$name/package.json').version")"
done
echo "@nestjs/cli $(npm view @nestjs/cli@12.1.0 version 2>/dev/null)"
