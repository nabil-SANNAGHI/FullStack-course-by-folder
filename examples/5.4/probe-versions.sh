#!/usr/bin/env bash
# file: examples/5.4/probe-versions.sh
# Prints the versions named in the Chapter 5.4 version box. The Nest, Zod, TypeScript
# and Node rows are read from the repository's own node_modules; class-validator,
# class-transformer and @nestjs/mapped-types are not in the repository yet (Section
# 5.4.8 adds them), so they are installed at the pinned versions in a mktemp -d folder
# that is removed on exit. Nothing is added to any package.json.
# Run from the repository root:
#   timeout 240 bash examples/5.4/probe-versions.sh > examples/5.4/probe-versions-output.txt
#   (and again to probe-versions-output-run1.txt; the two files must be equal)
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
ROOT=$(pwd)
T=$(mktemp -d)
trap 'rm -rf "$T"' EXIT
echo "node $(node -v)"
for name in typescript zod @nestjs/core @nestjs/common @nestjs/platform-express \
    @nestjs/testing reflect-metadata rxjs; do
  echo "$name $(node -p "require('$ROOT/node_modules/$name/package.json').version")"
done
cd "$T" && npm init -y >/dev/null
npm install --no-audit --no-fund --silent class-validator@0.15.1 \
  class-transformer@0.5.1 @nestjs/mapped-types@12.0.2 2>/dev/null
for name in class-validator class-transformer @nestjs/mapped-types; do
  echo "$name $(node -p "require('./node_modules/$name/package.json').version")"
done
