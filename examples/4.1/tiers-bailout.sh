#!/usr/bin/env bash
# file: examples/4.1/tiers-bailout.sh
# Prints the bailout lines of the ex-tiers starter and solution (Section 4.1.15).
# Run from the repo root: bash examples/4.1/tiers-bailout.sh
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
echo "node $(node -v)"
echo "\$ node --trace-deopt <starter> | grep 'bailout.*lineTotal'   (addresses cut, line broken)"
node --trace-deopt examples/4.1/exercises/ex-tiers/tiers.mts | grep 'bailout.*lineTotal' \
  | sed -E 's/0x[0-9a-f]+ //g; s/ \(sfi[^)]*\)//; s/, <Code.*//; s/ begin\. /\n  begin. /'
echo "\$ node --trace-deopt <file> | grep -c 'bailout.*lineTotal'   (starter, then solution)"
node --trace-deopt examples/4.1/exercises/ex-tiers/tiers.mts | grep -c 'bailout.*lineTotal'
node --trace-deopt examples/4.1/solutions/ex-tiers/tiers.mts | grep -c 'bailout.*lineTotal'
