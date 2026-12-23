#!/usr/bin/env bash
# file: examples/4.9/child-types.sh
# Shows the TS2339 for child.timedOut on a plain ChildProcess (@types/node 26.6.6): the
# source is examples/4.9/broken/child-timed-out.mts, which is excluded from the
# examples type-check and compiled alone through broken/tsconfig.json. Run from the
# repository root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
echo '$ npx tsc --noEmit -p examples/4.9/broken/tsconfig.json'
timeout 120 npx tsc --noEmit -p examples/4.9/broken/tsconfig.json 2>&1 \
  | grep child-timed-out | sed 's#examples/4.9/broken/##' | fold -s -w 86 | sed "s/ *$//"
