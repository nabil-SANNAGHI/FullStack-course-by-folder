#!/usr/bin/env bash
# file: examples/5.7/probe-contract-suite.sh
# WARNING: this script overwrites the saved outputs of its examples (and their -run1
# twins) in examples/5.7; run it to re-save them, then read `git diff`.
# Section 5.7.6: the contract suite against three adapters, the five candidates one at a
# time (a process each), and the two traps; each twice, runs diffed. No server and no
# port: in-memory databases and a temporary directory each example removes. Durations
# are cut from the spec reporter's lines (they vary); the order of tests is kept. Run
# from the repository root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.7
keep() { # the pass/fail lines and the three counts of one `node --test` run
  grep -E "^(✔|✖|ℹ (tests|pass|fail) )" | grep -v "failing tests" \
    | sed -E 's/ \([0-9.]+ms\)//' | awk '!seen[$0]++'
}
for r in "" "-run1"; do
  { echo "\$ node --test --test-reporter=spec examples/5.7/contract-run.test.mts"
    timeout 120 node --test --test-reporter=spec examples/5.7/contract-run.test.mts 2>&1 | keep
  } > $out/contract-run-output$r.txt
  : > $out/candidates-output$r.txt
  for v in cache-ref cache-tenant-ref empty-list sqlite wide-check; do
    { echo "\$ VARIANT=$v node --test --test-reporter=spec examples/5.7/candidates.test.mts"
      VARIANT=$v timeout 120 node --test --test-reporter=spec \
        examples/5.7/candidates.test.mts 2>&1 | keep
    } >> $out/candidates-output$r.txt
  done
  { echo "\$ node examples/5.7/contract-traps.mts"
    timeout 120 node examples/5.7/contract-traps.mts 2>&1
  } > $out/contract-traps-output$r.txt
done
for f in contract-run candidates contract-traps; do
  diff $out/$f-output.txt $out/$f-output-run1.txt \
    && echo "$f: two runs identical" || echo "$f: runs differ (above)"
done
pgrep -f '^[^ ]*node .*examples/5.7/' || true   # prints nothing when none is left
ls /tmp | grep -cE '^(contract|traps)-' || true  # 0: the temporary directories are gone
