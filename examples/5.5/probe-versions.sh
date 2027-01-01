#!/usr/bin/env bash
# file: examples/5.5/probe-versions.sh
# Prints the versions named in the Chapter 5.5 version box, read from the repository's
# own node_modules. Nothing is installed and no package.json changes (RxJS is a
# dependency of @nestjs/core).
# Run from the repository root:
#   timeout 60 bash examples/5.5/probe-versions.sh > examples/5.5/probe-versions-output.txt
#   (and again to probe-versions-output-run1.txt; the two files must be equal)
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
ROOT=$(pwd)
echo "node $(node -v)"
for name in typescript @types/node @types/express express zod @nestjs/core \
    @nestjs/common @nestjs/platform-express @nestjs/testing reflect-metadata rxjs; do
  echo "$name $(node -p "require('$ROOT/node_modules/$name/package.json').version")"
done
