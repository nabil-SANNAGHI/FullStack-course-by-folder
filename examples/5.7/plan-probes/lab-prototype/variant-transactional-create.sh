#!/usr/bin/env bash
# P13: what the shared contract suite says when POST /orders itself is made
# @Transactional() (one write, so no unit was needed). Works on a scratch copy made by
# apply-and-run.sh (KEEP=1); the live tree is not touched.
set -u
HERE=$(cd "$(dirname "$0")" && pwd)
source /opt/nvm/nvm.sh >/dev/null 2>&1; nvm use 26 >/dev/null 2>&1
LOG=$(mktemp); KEEP=1 bash "$HERE/apply-and-run.sh" > "$LOG" 2>&1
T=$(sed -n 's/^KEPT //p' "$LOG")
[ -d "$T" ] || { echo "no scratch copy"; exit 1; }
trap 'rm -rf "$T" "$LOG"' EXIT
cd "$T"
python3 - <<'PY'
p = "api-nest/src/orders/orders.controller.mts"
s = open(p).read()
old = "  @Post()\n  @HttpCode(HttpStatus.CREATED)\n  async create("
assert old in s
open(p, "w").write(s.replace(old, "  @Post()\n  @Transactional()\n  @HttpCode(HttpStatus.CREATED)\n  async create(", 1))
PY
node_modules/.bin/tsc -p api-nest/tsconfig.build.json --noCheck
node --test api-nest/dist/api-nest/test/contract.test.mjs 2>&1 > run.log
grep -E "^ℹ (tests|pass|fail)" run.log | tr '\n' ' '; echo
grep -E "^ *✖" run.log | sort -u | grep -v "failing tests"
grep -A8 "AssertionError" run.log | sed -n 1,9p | sed -E 's|file://[^ ]*||'
echo "leftover processes (must print nothing):"; pgrep -f "node .*$T" || true
