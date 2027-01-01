#!/usr/bin/env bash
# file: examples/5.10/probe-lab-b-hang-sample.sh
# One representative hang of probe-lab-b-mutants.sh, shown whole (Section 5.10.12), adapted
# from examples/5.9/probe-lab-b-hang-sample.sh. The hand-written mutant "loop never ends"
# (server/bin/load.mts: `while (started < options.requests)` becomes `while (true)`) is
# applied in a scratch copy of acme-orders, built, and adapters.test.mjs runs under
# `timeout -k 3 120` with `--test-force-exit --test-timeout=20000`: a test that is still
# waiting at its own 30 s limit (`{ timeout: 30_000 }` beats the 20 s flag) fails, named,
# and the process exits by itself. The original code runs
# the same file first, so the two outputs sit side by side. Durations are removed. The
# script lists the processes left in the scratch copy and kills them by pid. It reads the
# LIVE tree and edits only the scratch copy. Usage (repository root):
#   bash examples/5.10/probe-lab-b-hang-sample.sh
cd "$(dirname "$0")/../.." || exit 1
root=$PWD
real=$root/acme-orders
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
S=$(mktemp -d)
trap 'rm -rf "$S"' EXIT
sc=$S/acme-orders
mkdir "$sc" "$S/tmp"
cp -a "$real/package.json" "$real/package-lock.json" "$real/tsconfig.json" "$real/src" \
  "$real/server" "$real/api-express" "$real/api-contract" "$real/api-nest" "$sc/"
rm -rf "$sc/api-nest/dist"
ln -s "$real/node_modules" "$sc/node_modules"
export TMPDIR=$S/tmp
D=api-nest/dist/api-nest/test
man="node --disable-warning=ExperimentalWarning $root/examples/5.10/lab-b-manual-mutants.mjs"
id=$($man list "$real" | grep '"loop never ends"' | sed -E 's/.*"id":([0-9]+).*/\1/')
LIVE0=$(sha256sum "$real/server/bin/load.mts")
build() { (cd "$sc" && node_modules/.bin/tsc -p api-nest/tsconfig.build.json --noCheck \
  > /dev/null 2>&1); }
run() { # the test output, durations removed, then the exit code
  (cd "$sc" && timeout -k 3 120 node --enable-source-maps --test --test-force-exit \
    --test-timeout=20000 $D/adapters.test.mjs 2>&1; echo "exit code: $?") \
    | grep -E '^(✔|✖)|^ℹ (tests|pass|fail|cancelled) |^exit code|timed out' \
    | sed -E 's/ \([0-9.]+ms\)//' | awk '!seen[$0]++' | cut -c1-100
}
echo '$ node --test --test-force-exit --test-timeout=20000 \'
echo '    api-nest/dist/api-nest/test/adapters.test.mjs'
echo "original:"; build; run | sed 's/^/  /'
echo "mutant (while (started < options.requests) => while (true)):"
$man apply "$real" "$sc" "$id" > /dev/null
build; run | sed 's/^/  /'
left=""
for pid in $(pgrep -f "api-nest/dist/.*\.test\.mjs"); do
  [ "$(readlink /proc/$pid/cwd 2>/dev/null)" = "$sc" ] && left="$left $pid"
done
[ -n "$left" ] && kill -9 $left
echo "processes left in the scratch copy: $(echo $left | wc -w)"
echo "live file unchanged: $([ "$LIVE0" = "$(sha256sum "$real/server/bin/load.mts")" ] && echo yes || echo NO)"
