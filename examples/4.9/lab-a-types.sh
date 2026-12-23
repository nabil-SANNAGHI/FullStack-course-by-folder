#!/usr/bin/env bash
# file: examples/4.9/lab-a-types.sh
# Shows the two compiler messages Lab A works around (TS2339 `timedOut`, TS2722
# `process.disconnect`): the source is examples/4.9/broken/lab-a-types.mts, excluded
# from the examples type-check and compiled alone through broken/tsconfig.json. Run
# from the repository root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
echo '$ npx tsc --noEmit -p examples/4.9/broken/tsconfig.json'
timeout 120 npx tsc --noEmit -p examples/4.9/broken/tsconfig.json 2>&1 \
  | grep lab-a-types | sed 's#examples/4.9/broken/##' | fold -s -w 86 | sed "s/ *$//"
