#!/usr/bin/env bash
# file: examples/4.7/probe-versions.sh
# Prints the versions and runtime defaults named in the Chapter 4.7 version box.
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
echo "undici $(node -p process.versions.undici)"
echo "openssl (runtime) $(node -p process.versions.openssl)"
echo "openssl (command) $(openssl version)"
defaults='
const http = require("node:http");
const s = http.createServer();
console.log("headersTimeout", s.headersTimeout);
console.log("requestTimeout", s.requestTimeout);
console.log("keepAliveTimeout", s.keepAliveTimeout);
console.log("keepAliveTimeoutBuffer", s.keepAliveTimeoutBuffer);
console.log("timeout", s.timeout);
console.log("connectionsCheckingInterval", s.connectionsCheckingInterval);
console.log("http.maxHeaderSize", http.maxHeaderSize);
const a = http.globalAgent;
console.log("globalAgent keepAlive", a.keepAlive);
console.log("globalAgent maxSockets", a.maxSockets);
console.log("globalAgent maxFreeSockets", a.maxFreeSockets);
console.log("typeof fetch", typeof fetch);
console.log("typeof WebSocket", typeof WebSocket);
console.log("typeof EventSource", typeof EventSource);
'
timeout 20 node -e "$defaults"
