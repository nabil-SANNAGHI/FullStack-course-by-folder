#!/usr/bin/env bash
# file: examples/4.9/ipc-types.sh
# Shows the TS2722 for process.send(...) (optional in @types/node 26.6.6), then that
# the guard in ipc-echo.mts compiles. Writes a scratch file under examples/, removes it.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
f=examples/4.9/scratch-send.mts
cat > $f <<'TS'
process.send({ ready: true });
TS
echo '$ npx tsc --noEmit -p examples/tsconfig.json'
timeout 120 npx tsc --noEmit -p examples/tsconfig.json 2>&1 | grep scratch-send \
  | fold -s -w 86 | sed "s/ *$//"
rm -f $f
