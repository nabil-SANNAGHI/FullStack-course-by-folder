#!/usr/bin/env bash
# file: examples/4.4/probe-versions.sh
# Prints the versions and stream facts named in the Chapter 4.4 version box.
# Run from the repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
echo "NODE_OPTIONS \"${NODE_OPTIONS:-}\""
echo "node $(node -v)"
echo "typescript $(node -p 'require("./node_modules/typescript/package.json").version')"
echo "@types/node $(node -p 'require("./node_modules/@types/node/package.json").version')"
echo "tsx $(node -p 'require("./node_modules/tsx/package.json").version')"
echo "platform $(uname -sm)"
echo "cpus $(node -p 'require("os").availableParallelism()')"
echo "getDefaultHighWaterMark(false) $(node -p 'require("node:stream").getDefaultHighWaterMark(false)')"
echo "getDefaultHighWaterMark(true) $(node -p 'require("node:stream").getDefaultHighWaterMark(true)')"
