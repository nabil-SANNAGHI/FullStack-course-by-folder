#!/usr/bin/env bash
# file: examples/5.10/probe-upgrade.sh
# WARNING: this script overwrites the saved outputs of its example (and the -run1
# twin) in examples/5.10; run it to re-save them, then read `git diff`.
# Runs upgrade (Section 5.10.9) twice and diffs the runs. It reads the installed
# packages of the repository root only (no network, no install); three short child
# processes run `node -e` with a deprecation flag each. No port, no clock wait.
# Run from the repository root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/5.10
for r in "" "-run1"; do
  { echo "\$ node scripts/run-nest-example.mjs examples/5.10/upgrade.mts"
    timeout 120 node scripts/run-nest-example.mjs examples/5.10/upgrade.mts 2>&1
  } > $out/upgrade-output$r.txt
done
# The Nest 11 line is read from the planning-day registry probe (nothing installed).
{ echo "\$ grep express (plan-probes/10-upgrade-output.txt, npm view, read 2027-01-01)"
  grep --no-group-separator -B1 '"express"' $out/plan-probes/10-upgrade-output.txt \
    | sed -E 's/.*(platform-express@[0-9.]+).*/\1/; s/.*"express":"([0-9.]+)".*/  express \1/'
} > $out/express-by-nest-version.txt
diff $out/upgrade-output.txt $out/upgrade-output-run1.txt \
  && echo "upgrade: two runs identical" || echo "upgrade: runs differ (above)"
pgrep -f '^[^ ]*node .*examples/dist/5.10/' || true
