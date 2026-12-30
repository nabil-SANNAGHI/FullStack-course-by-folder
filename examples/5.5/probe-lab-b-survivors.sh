#!/usr/bin/env bash
# file: examples/5.5/probe-lab-b-survivors.sh
# The survivors of probe-lab-b-mutants.sh (Section 5.5.12), each tried against inputs that
# the tests of Lab B do not use (lab-b-survivor-probe.mjs). For every survivor listed in
# the detail file's .tsv (default: examples/5.5/lab-b-mutants-detail.txt.tsv) it applies
# the mutant in a scratch copy of acme-orders, runs the type check (`tsc -p api-nest
# --noEmit`: does the typecheck gate see it?), builds, runs the probe, and prints the
# lines that differ from the unmutated run. For a survivor in the shared suite the
# observation is instead the summary of the Nest suite and of the Part 04 and Express
# suites (the compiled Nest file, `server/test/contract.test.mts` and
# `api-express/test/contract.test.mts`). A mutant that prints no differing line is not
# "equivalent" for all inputs: only for the observations listed in the baseline. It reads
# the LIVE tree and edits only the scratch copy.
# Usage (repository root): bash this-script [tsv]
cd "$(dirname "$0")/../.." || exit 1
root=$PWD
real=$root/acme-orders
tsv=${1:-$root/examples/5.5/lab-b-mutants-detail.txt.tsv}
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
gen="node --disable-warning=ExperimentalWarning $root/examples/5.5/mutate.mjs"
man="node --disable-warning=ExperimentalWarning $root/examples/5.5/lab-b-manual-mutants.mjs"
export MUTATE_FILES="api-nest/src/app.module.mts api-nest/src/nest-host.mts \
api-nest/src/orders/orders.controller.mts api-nest/src/health/health.controller.mts \
api-nest/src/pipeline/known-error.mts api-contract/order-api.suite.mts"
first=$(grep -n 'if (features.auth)' "$real/api-contract/order-api.suite.mts" | cut -d: -f1)
known=$(grep -n '^// The code of an exception that carries none' \
  "$real/api-nest/src/pipeline/known-error.mts" | cut -d: -f1)
export MUTATE_MIN_LINE="{\"api-contract/order-api.suite.mts\": $first, \
\"api-nest/src/pipeline/known-error.mts\": $known}"
export MUTATE_SKIP_IN='{"api-contract/order-api.suite.mts": ["statement deleted"]}'
S=$(mktemp -d)
trap 'rm -rf "$S"' EXIT
sc=$S/acme-orders
mkdir "$sc" "$S/tmp"
cp -a "$real/package.json" "$real/tsconfig.json" "$real/src" "$real/server" \
  "$real/api-express" "$real/api-contract" "$real/api-nest" "$sc/"
rm -rf "$sc/api-nest/dist"
ln -s "$real/node_modules" "$sc/node_modules"
export TMPDIR=$S/tmp
build() {
  rm -rf "$sc/api-nest/dist"
  (cd "$sc" && timeout -k 3 120 node_modules/.bin/tsc -p api-nest/tsconfig.build.json --noCheck \
    > /dev/null 2>&1)
}
observe() { # the observations of the current build, to the file given
  (cd "$sc" && SCRATCH=$sc timeout -k 3 60 node --enable-source-maps \
    "$root/examples/5.5/lab-b-survivor-probe.mjs" > "$1" 2>&1)
  local label file
  for label in "Nest suite:api-nest/dist/api-nest/test/contract.test.mjs" \
    "Part 04 suite:server/test/contract.test.mts" \
    "Express suite:api-express/test/contract.test.mts"; do
    file=${label#*:}
    echo "${label%%:*}: $(cd "$sc" && timeout -k 3 120 node --test "$file" 2>&1 \
      | grep -E '^ℹ (tests|pass|fail) ' | tr '\n' ' ' | sed -E 's/ℹ //g')" >> "$1"
  done
}
echo '$ bash examples/5.5/probe-lab-b-survivors.sh'
build; observe $S/base.txt
echo "unmutated:"; sed 's/^/  /' $S/base.txt
(cd "$sc" && node_modules/.bin/tsc -p api-nest --noEmit > /dev/null 2>&1)
echo "unmutated typecheck exit: $?"
while IFS=$'\t' read -r id verdict how file line cls from to; do
  [ "$verdict" = survived ] || continue
  tool=${id:0:1}; n=${id:1}
  if [ $tool = g ]; then $gen apply "$real" "$sc" "$n" > /dev/null
  else $man apply "$real" "$sc" "$n" > /dev/null; fi
  (cd "$sc" && node_modules/.bin/tsc -p api-nest --noEmit > $S/tc.txt 2>&1); tc=$?
  build; observe $S/mut.txt
  echo "== $id ${file##*/}:$line $cls: $from => ${to:-(deleted)}" | cut -c1-90
  echo "  typecheck exit $tc$([ $tc -ne 0 ] && echo ": $(grep -c 'error TS' $S/tc.txt) error(s):" \
    "$(grep -m1 'error TS' $S/tc.txt | sed -E 's/^[^ ]+ //' | cut -c1-48)")"
  if diff $S/base.txt $S/mut.txt > $S/d.txt; then echo "  no observation differs"
  else grep -E '^[<>]' $S/d.txt | sed 's/^</  original:/; s/^>/  mutant:  /'; fi
  cp "$real/$file" "$sc/$file"
done < "$tsv"
for f in $(cut -f4 "$tsv" | sort -u); do cmp -s "$real/$f" "$sc/$f" || echo "scratch file differs: $f"; done
