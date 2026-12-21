#!/usr/bin/env bash
# file: examples/4.3/probe-source.sh
# Prints the lines of Node's own lib/buffer.js (embedded in the runtime) that the
# chapter cites. Run from the repo root. process.binding prints a deprecation warning
# on stderr, which is dropped.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
node -v
env -u NODE_OPTIONS node -e '
const lines = process.binding("natives").buffer.split("\n");
lines.forEach((text, i) => {
  if (/^const kPoolAlignment|over-allocated|createUnsafeAlignedBuffer\(poolSize|^  markAsUntransferable\(allocPool\)/.test(text)) console.log(`${i + 1}: ${text.trim()}`);
});
' 2>/dev/null
