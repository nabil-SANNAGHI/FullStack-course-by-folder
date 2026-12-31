#!/usr/bin/env bash
# file: examples/5.7/probe-lab-b-hang.sh
# Proof of where the mutant "timeout removed" hangs (Section 5.7.12): in a scratch copy of
# acme-orders (the live tree is only read) it removes the TimeoutInterceptor binding (hand
# mutant 27 of lab-b-manual-mutants.mjs), then runs each test file of the mutated area
# alone under `timeout -k 3 20`, and the transactional test twice: as the first draft wrote
# it (a saved copy, lab-b-first-draft-transactional.test.mts.txt: a request with no
# deadline, awaited for ever) and as the lab ships it (the request carries a 5 s abort
# signal). It prints the exit code of each run (124: `timeout` ended it; 137: the -k kill
# was needed) and the processes left in the scratch copy, killed by pid. Usage (repository
# root):
#   bash examples/5.7/probe-lab-b-hang.sh
cd "$(dirname "$0")/../.." || exit 1
root=$PWD
real=$root/acme-orders
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
man="node --disable-warning=ExperimentalWarning $root/examples/5.7/lab-b-manual-mutants.mjs"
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
build() { (cd "$sc" && node_modules/.bin/tsc -p api-nest/tsconfig.build.json --noCheck); }
left() { # processes whose working folder is the scratch copy: killed by pid
  local n=0 pid
  for pid in $(pgrep -f "api-nest/dist/.*\.test\.mjs"); do
    if [ "$(readlink /proc/$pid/cwd 2>/dev/null)" = "$sc" ]; then kill -9 "$pid"; n=$((n+1)); fi
  done
  echo $n
}
echo '$ bash examples/5.7/probe-lab-b-hang.sh'
echo "mutant: $($man list "$real" | grep '"timeout removed"' | cut -c1-82)"
echo "apply: $($man apply "$real" "$sc" 27)"
build
run() {
  (cd "$sc" && timeout -k 3 20 node --test $D/transactional.test.mjs > "$S/out.txt" 2>&1)
  echo "$1: exit $?, $(grep -E '^ℹ (pass|fail|cancelled) ' "$S/out.txt" | tr '\n' ' ' \
    | sed -E 's/ℹ //g')processes left: $(left)"
}
cp "$sc/api-nest/test/transactional.test.mts" "$S/shipped.mts"
cp "$root/examples/5.7/lab-b-first-draft-transactional.test.mts.txt" \
  "$sc/api-nest/test/transactional.test.mts"
build
run "first draft's test, timeout removed"
cp "$S/shipped.mts" "$sc/api-nest/test/transactional.test.mts"
build
run "shipped test, timeout removed      "
for f in transaction orders-batch orders-service pipeline-order interceptors; do
  (cd "$sc" && timeout -k 3 20 node --test $D/$f.test.mjs > "$S/out.txt" 2>&1)
  echo "$f.test, timeout removed: exit $?, $(grep -E '^ℹ (pass|fail|cancelled) ' "$S/out.txt" \
    | tr '\n' ' ' | sed -E 's/ℹ //g')processes left: $(left)"
done
cp "$real/api-nest/src/pipeline/pipeline.module.mts" "$sc/api-nest/src/pipeline/"
build
run "shipped test, unmutated            "
cmp -s "$real/api-nest/test/transactional.test.mts" "$sc/api-nest/test/transactional.test.mts" \
  && echo "live test file unchanged: yes"
