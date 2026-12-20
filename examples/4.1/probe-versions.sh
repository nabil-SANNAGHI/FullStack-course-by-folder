#!/usr/bin/env bash
# file: examples/4.1/probe-versions.sh
# Prints the versions named in the Chapter 4.1 version box. Run from the repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
echo "node $(node -v)"
node -p 'const v = process.versions; `v8 ${v.v8}\nuv ${v.uv}\nlts ${process.release.lts}`'
echo "typescript $(node -p 'require("./node_modules/typescript/package.json").version')"
echo "@types/node $(node -p 'require("./node_modules/@types/node/package.json").version')"
echo "tsx $(node -p 'require("./node_modules/tsx/package.json").version')"
echo "curl $(curl --version | head -1 | cut -d' ' -f2)"
echo "platform $(uname -sm)"
