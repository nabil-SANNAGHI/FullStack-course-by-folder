#!/usr/bin/env bash
# file: examples/4.6/probe-versions.sh
# Prints the versions and runtime facts named in the Chapter 4.6 version box.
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
echo "defaultMaxListeners $(node -p "require('node:events').defaultMaxListeners")"
echo "typeof AsyncLocalStorage.snapshot $(node -p \
  "typeof require('node:async_hooks').AsyncLocalStorage.snapshot")"
echo "typeof EventEmitterAsyncResource $(node -p \
  "typeof require('node:events').EventEmitterAsyncResource")"
echo "typeof tracingChannel $(node -p \
  "typeof require('node:diagnostics_channel').tracingChannel")"
# Which implementation does AsyncLocalStorage use? The stack of a run() call names it.
impl='
const { AsyncLocalStorage } = require("node:async_hooks");
const als = new AsyncLocalStorage();
als.run(1, () => {
  const lines = new Error().stack.split("\n");
  const hit = lines.find((l) => l.includes("internal/async_local_storage"));
  const file = hit?.match(/node:internal\/async_local_storage\/[a-z_]+/);
  console.log(file ? file[0] : "no match");
});
'
echo "default implementation:"
timeout 20 node -e "$impl"
echo "with --no-async-context-frame:"
timeout 20 node --no-async-context-frame -e "$impl"
echo "NODE_OPTIONS mentions async-context-frame: $(
  [[ "${NODE_OPTIONS:-}" == *async-context-frame* ]] && echo yes || echo no)"
