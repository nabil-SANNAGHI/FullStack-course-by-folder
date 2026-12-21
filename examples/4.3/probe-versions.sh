#!/usr/bin/env bash
# file: examples/4.3/probe-versions.sh
# Prints the versions and Buffer facts named in the Chapter 4.3 version box.
# Run from the repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
echo "node $(node -v)"
echo "typescript $(node -p 'require("./node_modules/typescript/package.json").version')"
echo "@types/node $(node -p 'require("./node_modules/@types/node/package.json").version')"
echo "tsx $(node -p 'require("./node_modules/tsx/package.json").version')"
echo "platform $(uname -sm)"
echo "cpus $(node -p 'require("os").availableParallelism()')"
echo "Buffer.poolSize $(node -p 'Buffer.poolSize')"
echo "buffer.constants $(node -p 'JSON.stringify(require("buffer").constants)')"
