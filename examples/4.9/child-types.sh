#!/usr/bin/env bash
# file: examples/4.9/child-types.sh
# Shows the TS2339 for child.timedOut on a plain ChildProcess (@types/node 26.6.6).
# Writes a scratch file under the repository's examples/ so the tsconfig applies,
# type-checks it, removes it. Run from the repository root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
f=examples/4.9/scratch-timedout.mts
cat > $f <<'TS'
import { spawn } from "node:child_process";
const child = spawn(process.execPath, ["-e", ""], { timeout: 300 });
console.log(child.timedOut);
TS
echo '$ npx tsc --noEmit -p examples/tsconfig.json'
timeout 120 npx tsc --noEmit -p examples/tsconfig.json 2>&1 | grep scratch-timedout | fold -s -w 86 | sed "s/ *$//"
rm -f $f
