#!/usr/bin/env bash
# file: examples/5.9/probe-lab-b-hang-sample.sh
# One representative hang of probe-lab-b-mutants.sh, shown whole (Section 5.9.12). Mutant
# m12 (quote-client.mts, the `timeout(this.deadlineMs)` operator removed) is applied in a
# scratch copy of acme-orders, built, and the two test files that cover the client run
# under `timeout -k 3 120` with `--test-force-exit --test-timeout=20000`: a test that is
# still waiting after 20 s fails, named, and the process exits by itself. The original
# code runs the same files first, so the two outputs sit side by side. Durations are
# removed. The script lists the processes left in the scratch copy and kills them by pid.
# It reads the LIVE tree and edits only the scratch copy. Usage (repository root):
#   bash examples/5.9/probe-lab-b-hang-sample.sh
cd "$(dirname "$0")/../.." || exit 1
root=$PWD
real=$root/acme-orders
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
S=$(mktemp -d)
trap 'rm -rf "$S"' EXIT
sc=$S/acme-orders
mkdir "$sc" "$S/tmp"
cp -a "$real/package.json" "$real/tsconfig.json" "$real/src" "$real/server" \
  "$real/api-express" "$real/api-contract" "$real/api-nest" "$sc/"
rm -rf "$sc/api-nest/dist"
ln -s "$real/node_modules" "$sc/node_modules"
export TMPDIR=$S/tmp
D=api-nest/dist/api-nest/test
LIVE0=$(sha256sum "$real/api-nest/src/quote/quote-client.mts")
build() { (cd "$sc" && node_modules/.bin/tsc -p api-nest/tsconfig.build.json --noCheck \
  > /dev/null 2>&1); }
run() { # the test output, durations removed, then the exit code
  (cd "$sc" && timeout -k 3 120 node --enable-source-maps --test --test-force-exit \
    --test-timeout=20000 $D/quote-client.test.mjs $D/quote-api.test.mjs 2>&1; \
    echo "exit code: $?") | grep -E '^(✔|✖)|^ℹ (tests|pass|fail|cancelled) |^exit code|timed out' \
    | sed -E 's/ \([0-9.]+ms\)//' | awk '!seen[$0]++' | cut -c1-100
}
echo '$ node --test --test-force-exit --test-timeout=20000 \'
echo '    api-nest/dist/api-nest/test/{quote-client,quote-api}.test.mjs'
echo "original:"; build; run | sed 's/^/  /'
echo "mutant m12 (.pipe(timeout(this.deadlineMs)) => .pipe()):"
node --disable-warning=ExperimentalWarning "$root/examples/5.9/lab-b-manual-mutants.mjs" \
  apply "$real" "$sc" 12 > /dev/null
build; run | sed 's/^/  /'
left=""
for pid in $(pgrep -f "api-nest/dist/.*\.test\.mjs"); do
  [ "$(readlink /proc/$pid/cwd 2>/dev/null)" = "$sc" ] && left="$left $pid"
done
[ -n "$left" ] && kill -9 $left
echo "processes left in the scratch copy: $(echo $left | wc -w)"
echo "live file unchanged: $([ "$LIVE0" = "$(sha256sum "$real/api-nest/src/quote/quote-client.mts")" ] && echo yes || echo NO)"
