#!/usr/bin/env bash
# file: examples/5.7/probe-clinic.sh
# WARNING: this script overwrites the saved outputs of clinic in examples/5.7;
# run it to re-save them, then read `git diff`.
# Runs clinic twice with plain node (Section 5.7.13; the server listens on port 0,
# databases are `:memory:`), then type-checks broken/sync-interface.mts (symptom a,
# expected to fail), and diffs the runs. Run from the repository root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.7
for r in "" "-run1"; do
  { echo "\$ node examples/5.7/clinic.mts"
    timeout 120 node examples/5.7/clinic.mts 2>&1
    echo "\$ npx tsc --noEmit -p examples/5.7/broken/tsconfig.broken.json"
    timeout 120 npx tsc --noEmit -p $out/broken/tsconfig.broken.json 2>&1 \
      | fold -s -w 86 | sed 's/ *$//'
  } > $out/clinic-output$r.txt
done
diff $out/clinic-output.txt $out/clinic-output-run1.txt \
  && echo "clinic: two runs identical" || echo "clinic: runs differ (above)"
pgrep -f '^[^ ]*node .*examples/5.7/' || true   # prints nothing when none is left
