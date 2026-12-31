#!/usr/bin/env bash
# file: examples/5.7/probe-file-adapter.sh
# WARNING: this script overwrites file-adapter-output.txt and its -run1 twin in
# examples/5.7; run it to re-save them, then read `git diff`.
# Runs file-adapter-run twice (Section 5.7.4) and diffs the runs. The example imports
# the live store of Section 4.5 from outside examples/, which the Nest build (rootDir
# examples/) refuses, so it runs with Node's type stripping, not run-nest-example. No
# server and no port: a temporary directory the example removes. Run from the root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.7
for r in "" "-run1"; do
  { echo "\$ node examples/5.7/file-adapter-run.mts"
    timeout 120 node examples/5.7/file-adapter-run.mts 2>&1
  } > $out/file-adapter-output$r.txt
done
diff $out/file-adapter-output.txt $out/file-adapter-output-run1.txt \
  && echo "file-adapter: two runs identical" || echo "file-adapter: runs differ (above)"
pgrep -f '^[^ ]*node .*examples/5.7/' || true   # prints nothing when none is left
ls /tmp | grep -c '^file-adapter-' || true       # 0: the temporary directory is gone
