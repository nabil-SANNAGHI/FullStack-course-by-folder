#!/usr/bin/env bash
# file: examples/5.10/probe-choosing.sh
# WARNING: this script overwrites the saved outputs of its example (and the -run1
# twin) in examples/5.10; run it to re-save them, then read `git diff`.
# Runs choosing (Section 5.10.10) twice and diffs the runs. It reads the installed
# packages of the repository root (hono 5.0.7 is a root devDependency, D455); Express
# listens on port 0 (never printed); Fastify and Hono make requests with no server.
# No clock wait. Run from the repository root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.10
for r in "" "-run1"; do
  { echo "\$ node examples/5.10/choosing.mts"
    timeout 120 node examples/5.10/choosing.mts 2>&1
  } > $out/choosing-output$r.txt
done
diff $out/choosing-output.txt $out/choosing-output-run1.txt \
  && echo "choosing: two runs identical" || echo "choosing: runs differ (above)"
pgrep -f '^[^ ]*node .*examples/5.10/choosing' || true
