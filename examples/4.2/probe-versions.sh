#!/usr/bin/env bash
# file: examples/4.2/probe-versions.sh
# Prints the versions and machine facts named in the Chapter 4.2 version box.
# Run from the repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
echo "node $(node -v)"
echo "typescript $(node -p 'require("./node_modules/typescript/package.json").version')"
echo "@types/node $(node -p 'require("./node_modules/@types/node/package.json").version')"
echo "tsx $(node -p 'require("./node_modules/tsx/package.json").version')"
echo "platform $(uname -sm)"
echo "cpus $(node -p 'require("os").availableParallelism()')"
echo "heap limit MiB (NODE_OPTIONS unset) $(env -u NODE_OPTIONS node -p \
  'require("v8").getHeapStatistics().heap_size_limit / 1048576')"
