#!/usr/bin/env bash
# file: examples/4.8/probe-log.sh
# Runs the 4.8.5 logger demo twice and saves the output; saves the pino README lines
# the section's table quotes (npm registry; pino is not installed).
# Run from the repository root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.8
for r in "" "-run1"; do
  { echo "node $(node -v)"
    echo '$ node examples/4.8/log-demo.mts'
    timeout 60 node examples/4.8/log-demo.mts 2>&1
  } > $out/log-demo-output$r.txt
done
diff $out/log-demo-output.txt $out/log-demo-output-run1.txt && echo "log-demo: identical"
for r in "" "-run1"; do
  { echo '$ npm view pino version'
    timeout 60 npm view pino version 2>&1
    echo '$ npm view pino readme | grep -o -E ...  (matched parts only)'
    pat='"level":30,[^}]*"hostname"|child\(\{[^}]*\}\)|\[(Redaction|Child)[^]]*\]'
    pat+='|run in a worker thread|over 5x faster'
    timeout 60 npm view pino readme 2>&1 | grep -o -E "$pat"
  } > $out/pino-readme-output$r.txt
done
diff $out/pino-readme-output.txt $out/pino-readme-output-run1.txt \
  && echo "pino: identical"
