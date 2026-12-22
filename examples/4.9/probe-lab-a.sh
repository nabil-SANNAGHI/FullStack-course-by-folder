#!/usr/bin/env bash
# file: examples/4.9/probe-lab-a.sh
# Lab A (Section 4.9.11): the 14 new tests twice (durations removed), ten more runs idle
# and ten under CPU load (pass counts only), the demo twice, the two compiler messages
# the lab works around, then the checkpoint commands once. Every child is killed by pid
# and the script ends by counting what is left. Run from the repository root.
cd "$(dirname "$0")/../../acme-orders" || exit 1
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=../examples/4.9
tests="server/test/run-tool.test.mts server/test/run-summary.test.mts"
keep() { grep -E '^(✔|✖|ℹ (tests|pass|fail) )' | sed -E 's/ \([0-9.]+ms\)//'; }
for r in "" "-run1"; do
  {
    echo "\$ node --test $tests"
    timeout 120 node --test $tests 2>&1 | keep
  } > $out/lab-a-tests-output$r.txt
  { echo '$ node examples/4.9/lab-a-demo.mts'
    timeout 120 node $out/lab-a-demo.mts 2>&1
  } > $out/lab-a-demo-output$r.txt
done
diff $out/lab-a-tests-output.txt $out/lab-a-tests-output-run1.txt && echo "tests identical"
diff $out/lab-a-demo-output.txt $out/lab-a-demo-output-run1.txt && echo "demo identical"
{
  echo "\$ for i in \$(seq 1 10); do node --test \\"
  echo "    server/test/run-tool.test.mts server/test/run-summary.test.mts; done \\"
  echo "    | grep -E '^ℹ (pass|fail) '"
  for i in $(seq 1 10); do timeout 120 node --test $tests 2>&1; done \
    | grep -E '^ℹ (pass|fail) '
} > $out/lab-a-repeat-output.txt
# Under load: four busy loops (one per CPU), started here, stopped by pid.
busy=()
for i in 1 2 3 4; do node -e 'for (;;) {}' & busy+=($!); done
{
  echo "\$ # the same ten runs while four processes keep the four CPUs busy"
  for i in $(seq 1 10); do timeout 120 node --test $tests 2>&1; done \
    | grep -E '^ℹ (pass|fail) '
} > $out/lab-a-load-output.txt
kill "${busy[@]}"; wait "${busy[@]}" 2>/dev/null
# The two compiler messages: a scratch file in server/src/child, removed on exit.
scratch=server/src/child/scratch-types.mts
trap 'rm -f $scratch' EXIT
cat > $scratch <<'TS'
import type { ExecFileException } from "node:child_process";
export const timed = (error: ExecFileException) => error.timedOut;
export const stop = () => process.disconnect();
TS
{
  echo '$ npx tsc -p server'
  timeout 120 npx tsc -p server 2>&1 | grep scratch-types \
    | sed 's#server/src/child/##' | fold -s -w 86 | sed "s/ *$//"
} > $out/lab-a-types-output.txt
rm -f $scratch
{
  echo '$ npm test'
  timeout 500 npm test 2>&1 | grep -E '^ℹ (tests|pass|fail) '
  echo '$ npm run typecheck; echo $?'
  npm run typecheck > /dev/null 2>&1; echo $?
  echo '$ node --test server/test/'
  timeout 300 node --test server/test/ 2>&1 | grep -E '^ℹ (tests|pass|fail) '
} > $out/lab-a-checkpoint-output.txt
cat $out/lab-a-checkpoint-output.txt $out/lab-a-types-output.txt
echo "left: $(pgrep -fc '^[^ ]*node .*(summary-process\.mts|setInterval|for \(;;\))')"
