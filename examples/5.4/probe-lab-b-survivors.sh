#!/usr/bin/env bash
# file: examples/5.4/probe-lab-b-survivors.sh
# The survivors of probe-lab-b-mutants.sh (Section 5.4.12), each tried against inputs that
# the tests of Lab B do not use (adapted from examples/5.4/probe-lab-a-survivors.sh). For
# every survivor of a source file in the detail file's .tsv (default:
# examples/5.4/lab-b-mutants-detail.txt.tsv) it applies the mutant in a scratch copy of
# acme-orders, runs the type check (`tsc -p api-nest --noEmit`: does the typecheck gate
# see it?), builds, runs lab-b-survivor-probe.mjs, and prints the lines that differ from
# the unmutated run. A survivor in a test or suite file is not tried: it changes what a
# test does, not what the application answers, and its effect is the count or the
# cleanup of the detail file. A mutant that prints no differing line is not "equivalent"
# for all inputs: only for the observations listed in the baseline. It reads the LIVE
# tree and edits only the scratch copy.
# Usage (repository root): bash examples/5.4/probe-lab-b-survivors.sh [tsv]
cd "$(dirname "$0")/../.." || exit 1
root=$PWD
real=$root/acme-orders
tsv=${1:-$root/examples/5.4/lab-b-mutants-detail.txt.tsv}
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
export MUTATE_FILES="api-nest/src/orders/orders.controller.mts \
api-nest/src/orders/orders.service.mts api-nest/src/store/store.module.mts \
api-nest/src/app.module.mts api-nest/src/nest-host.mts"
gen="node --disable-warning=ExperimentalWarning $root/examples/5.4/mutate.mjs"
man="node --disable-warning=ExperimentalWarning $root/examples/5.4/lab-b-manual-mutants.mjs"
S=$(mktemp -d)
trap 'rm -rf "$S"' EXIT
sc=$S/acme-orders
mkdir "$sc" "$S/tmp"
cp -a "$real/package.json" "$real/tsconfig.json" "$real/src" "$real/server" \
  "$real/api-express" "$real/api-nest" "$real/api-contract" "$sc/"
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
    "$root/examples/5.4/lab-b-survivor-probe.mjs" > "$1" 2>&1)
}
echo '$ bash examples/5.4/probe-lab-b-survivors.sh'
build; observe $S/base.txt
echo "unmutated:"; sed 's/^/  /' $S/base.txt
(cd "$sc" && node_modules/.bin/tsc -p api-nest --noEmit > /dev/null 2>&1)
echo "unmutated typecheck exit: $?"
while IFS=$'\t' read -r id verdict how file line cls from to; do
  [ "$verdict" = survived ] || continue
  echo "== $id ${file##*/}:$line $cls: $from => ${to:-(deleted)}" | cut -c1-90
  case $file in
    api-nest/test/*|api-contract/*)
      echo "  a test or suite file: not tried against the application"; continue ;;
  esac
  tool=${id:0:1}; n=${id:1}
  if [ $tool = g ]; then $gen apply "$real" "$sc" "$n" > /dev/null
  else $man apply "$real" "$sc" "$n" > /dev/null; fi
  (cd "$sc" && node_modules/.bin/tsc -p api-nest --noEmit > $S/tc.txt 2>&1); tc=$?
  build; observe $S/mut.txt
  echo "  typecheck exit $tc$([ $tc -ne 0 ] && echo ": $(grep -c 'error TS' $S/tc.txt) error(s):" \
    "$(grep -m1 'error TS' $S/tc.txt | sed -E 's/^[^ ]+ //' | cut -c1-48)")"
  if diff $S/base.txt $S/mut.txt > $S/d.txt; then echo "  no observation differs"
  else grep -E '^[<>]' $S/d.txt | sed 's/^</  original:/; s/^>/  mutant:  /'; fi
  cp "$real/$file" "$sc/$file"
done < "$tsv"
for f in $(cut -f4 "$tsv" | sort -u); do cmp -s "$real/$f" "$sc/$f" || echo "scratch file differs: $f"; done
