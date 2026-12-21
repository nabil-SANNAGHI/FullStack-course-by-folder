#!/usr/bin/env bash
# file: examples/4.5/probe-versions.sh
# Prints the versions and runtime facts named in the Chapter 4.5 version box.
# Run from the repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
echo "NODE_OPTIONS \"${NODE_OPTIONS:-}\""
echo "node $(node -v)"
echo "typescript $(node -p 'require("./node_modules/typescript/package.json").version')"
echo "@types/node $(node -p 'require("./node_modules/@types/node/package.json").version')"
echo "tsx $(node -p 'require("./node_modules/tsx/package.json").version')"
echo "platform $(uname -sm)"
echo "cpus $(node -p 'require("os").availableParallelism()')"
echo "uid $(id -u)"
echo "file stream highWaterMark $(node -p \
  "require('node:fs').createReadStream('/etc/hostname').readableHighWaterMark")"
echo "typeof util.parseArgs $(node -p "typeof require('node:util').parseArgs")"
echo "typeof fs.glob $(node -p "typeof require('node:fs').glob")"
echo "typeof fs.promises.glob $(node -p "typeof require('node:fs/promises').glob")"
echo "typeof fs.promises.mkdtempDisposable $(node -p \
  "typeof require('node:fs/promises').mkdtempDisposable")"
# A FileHandle that is opened, dropped and then garbage collected.
dir=$(mktemp -d)
echo hi > "$dir/f.txt"
timeout 20 node --expose-gc -e '
const fsp = require("node:fs/promises");
(async () => {
  await fsp.open(process.argv[1]);
  await new Promise((r) => setTimeout(r, 10));
  global.gc();
  await new Promise((r) => setTimeout(r, 100));
  console.log("still running");
})();
' "$dir/f.txt" > "$dir/out.txt" 2>&1
echo "dropped FileHandle exit code $?"
grep -E "ERR_INVALID_STATE|FileHandle object|still running" "$dir/out.txt" \
  | sed -e "s#$dir#<dir>#g" | head -3
rm -rf "$dir"
