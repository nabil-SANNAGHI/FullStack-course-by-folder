#!/usr/bin/env bash
# file: examples/4.2/probe-lab-a-timeout.sh
# Section 4.2.10 after the review fix: the six-test file (the final price-pool.test.mts
# without test 7 and its import), with the per-test timeout. Run from the repo root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
echo "node $(node -v), $(nproc) CPUs"
cd acme-orders || exit 1
six=server/test/price-pool-six.test.mts
python3 - "$six" <<'PY'
import sys
f = open("server/test/price-pool.test.mts").read()
f = f.replace('import { startLoopProbe } from "../src/loop-probe.mts";\n', "")
open(sys.argv[1], "w").write(f[: f.index('test("a pool leaves the loop free')].rstrip("\n") + "\n")
PY
echo "== the six tests, plain node"
node --test "$six" 2>&1 | grep -E '^(✔|✖)|^ℹ (tests|pass|fail) '
rm -f "$six"
echo "== typecheck, whole project"
npm run typecheck >/dev/null 2>&1; echo "typecheck exit $?"
