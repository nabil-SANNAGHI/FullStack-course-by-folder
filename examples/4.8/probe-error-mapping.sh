#!/usr/bin/env bash
# file: examples/4.8/probe-error-mapping.sh
# Runs the 4.8.8 demo twice, type-checks the two probe files in examples/4.8/broken/
# and saves everything. Run from the repository root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.8
for r in "" "-run1"; do
  { echo "node $(node -v)"
    echo '$ node examples/4.8/error-mapping-demo.mts'
    timeout 60 node examples/4.8/error-mapping-demo.mts 2>&1
  } > $out/error-mapping-output$r.txt
done
diff $out/error-mapping-output.txt $out/error-mapping-output-run1.txt \
  && echo "error-mapping: two runs identical"
for r in "" "-run1"; do
  { echo "tsc $(npx tsc -v)"
    echo '$ npx tsc -p examples/4.8/broken/tsconfig.json'
    timeout 120 npx tsc -p examples/4.8/broken/tsconfig.json 2>&1 \
      | fold -s -w 88 | sed "s/ *$//"
    echo "exit ${PIPESTATUS[0]} (lines wrapped at 88 for print)"
  } > $out/error-mapping-tsc$r.txt
done
diff $out/error-mapping-tsc.txt $out/error-mapping-tsc-run1.txt && echo "tsc: identical"
