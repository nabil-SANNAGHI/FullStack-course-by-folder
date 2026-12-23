#!/usr/bin/env bash
# file: examples/4.9/ipc-types.sh
# Shows the TS2722 for process.send(...) (optional in @types/node 26.6.6): the source
# is examples/4.9/broken/ipc-send.mts, excluded from the examples type-check and
# compiled alone through broken/tsconfig.json. Run from the repository root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
echo '$ npx tsc --noEmit -p examples/4.9/broken/tsconfig.json'
timeout 120 npx tsc --noEmit -p examples/4.9/broken/tsconfig.json 2>&1 \
  | grep ipc-send | sed 's#examples/4.9/broken/##' | fold -s -w 86 | sed "s/ *$//"
