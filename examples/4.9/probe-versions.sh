#!/usr/bin/env bash
# file: examples/4.9/probe-versions.sh
# Prints the versions and machine facts named in the Chapter 4.9 version box.
# Run from the repository root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
echo "NODE_OPTIONS \"${NODE_OPTIONS:-}\""
echo "node $(node -v)"
echo "typescript $(node -p 'require("./node_modules/typescript/package.json").version')"
echo "@types/node $(node -p 'require("./node_modules/@types/node/package.json").version')"
echo "tsx $(node -p 'require("./node_modules/tsx/package.json").version')"
types=./node_modules/@types/node
echo "@types/node mentions of timedOut: $(grep -rc timedOut $types/*.d.ts |
  awk -F: '{ n += $2 } END { print n }')"
echo "os.availableParallelism() $(node -p 'require("node:os").availableParallelism()')"
echo "os.cpus().length $(node -p 'require("node:os").cpus().length')"
echo "nproc $(nproc)"
echo "process.platform $(node -p 'process.platform')"
echo "platform $(uname -sm)"
echo "uid $(id -u)"
