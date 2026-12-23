#!/usr/bin/env bash
# file: examples/4.8/probe-versions.sh
# Prints the versions named in the Chapter 4.8 version box. Run from the repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
echo "NODE_OPTIONS \"${NODE_OPTIONS:-}\""
echo "node $(node -v)"
echo "typescript $(node -p 'require("./node_modules/typescript/package.json").version')"
echo "@types/node $(node -p 'require("./node_modules/@types/node/package.json").version')"
echo "tsx $(node -p 'require("./node_modules/tsx/package.json").version')"
zodjson=./acme-orders/node_modules/zod/package.json
echo "zod (acme-orders) $(node -p "require('$zodjson').version")"
echo "platform $(uname -sm)"
echo "uid $(id -u)"
echo "npm view zod version $(timeout 60 npm view zod version)"
