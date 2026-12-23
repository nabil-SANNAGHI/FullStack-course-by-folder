#!/usr/bin/env bash
# file: examples/4.8/probe-process-failure.sh
# Runs the 4.8.10 examples twice (-output.txt and -output-run1.txt, diffed). Each run
# is a child process with a 10 s bound; stack frames and PIDs are normalised. The
# printed commands (`node crash-handlers.mts ...`) are the ones typed in examples/4.8/.
# Run from the repository root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.8
node=$(node -p process.execPath)
norm() { sed -f examples/4.6/trim.sed | sed 's/(node:[0-9]*)/(node:<pid>)/'; }
for r in "" "-run1"; do
  f=$out/process-failure-output$r.txt
  echo "node $($node -v)" > $f
  for mode in none log exitcode exit policy; do
    for kind in throw reject; do
      echo "\$ node crash-handlers.mts $mode $kind" >> $f
      timeout 10 $node $out/crash-handlers.mts $mode $kind 2>&1 \
        | norm | grep -E '^(Error:|handler|timer|exit event|\{)' >> $f
      echo "exit ${PIPESTATUS[0]}" >> $f
    done
  done
  echo '$ node --unhandled-rejections=warn crash-handlers.mts none reject' >> $f
  timeout 10 $node --unhandled-rejections=warn $out/crash-handlers.mts none reject \
    2>&1 | norm | grep -E '^(\(node|timer|exit event)' | cut -c1-90 >> $f
  echo "exit ${PIPESTATUS[0]}" >> $f
  echo '$ node process-warning.mts' >> $f
  timeout 10 $node $out/process-warning.mts 2>&1 | norm | cut -c1-90 >> $f
  echo "exit ${PIPESTATUS[0]}" >> $f
  g=$out/request-throw-output$r.txt
  echo "node $($node -v)" > $g
  echo '$ node request-throw.mts' >> $g
  timeout 20 $node $out/request-throw.mts >> $g 2>&1
  echo "exit $?" >> $g
done
diff $out/request-throw-output.txt $out/request-throw-output-run1.txt \
  && echo "request-throw: runs identical"
diff $out/process-failure-output.txt $out/process-failure-output-run1.txt \
  && echo "process-failure: runs identical"
