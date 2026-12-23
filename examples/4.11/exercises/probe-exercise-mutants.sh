#!/usr/bin/env bash
# file: examples/4.11/exercises/probe-exercise-mutants.sh
# Usage (repository root): bash examples/4.11/exercises/probe-exercise-mutants.sh [detail]
# Section 4.11.14: one deliberate bug at a time in a solution, applied in a SCRATCH COPY
# (a temp folder holding copies of exercises/ and solutions/); the exercise's check must
# fail, or the mutant is a survivor (the check is too weak). Two sources: every third
# candidate of the generator (../mutate.mjs, through MUTATE_FILES) and the hand-written
# list (manual-mutants.mjs). Each check runs under `timeout -k 3 15`: exit 124 (or 137,
# the kill) is a hung mutant, counted apart. After every mutant the processes whose
# command line holds the scratch folder are listed, killed by pid and counted. Never run
# two copies at once. The end shows the real tree is unchanged (hashes, git status).
cd "$(dirname "$0")/../../.." || exit 1
root=$PWD
detail=${1:-/dev/null}
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
unset NODE_OPTIONS
S0=examples/4.11/solutions
export MUTATE_FILES="$S0/ex-exit/exit-code.mts $S0/ex-readyz/readyz.mts \
$S0/ex-budget/budget.mts $S0/ex-heap/heap-flag.mts $S0/ex-steps/per-step.mts \
$S0/ex-steps/overrun-test.mts $S0/ex-drainz/drainz.mts"
gen="node --disable-warning=ExperimentalWarning $root/examples/4.11/mutate.mjs"
man="node $root/examples/4.11/exercises/manual-mutants.mjs"
S=$(mktemp -d)
trap 'rm -rf "$S"' EXIT
mkdir -p "$S/examples/4.11"
cp -r examples/4.11/exercises examples/4.11/solutions "$S/examples/4.11/"
tree_hash() { (cd "$root" && { git status --porcelain -- acme-orders course book; \
  git diff -- acme-orders course book; \
  find examples/4.11/exercises examples/4.11/solutions -type f | sort | xargs md5sum; \
  } | md5sum | cut -c1-12); }
TREE0=$(tree_hash)
check_of() { # the exercise a solution file belongs to
  case $1 in
    *ex-exit/*) echo exit ;; *ex-readyz/*) echo readyz ;; *ex-budget/*) echo budget ;;
    *ex-heap/*) echo heap ;; *ex-steps/*) echo steps ;; *ex-drainz/*) echo drainz ;;
  esac
}
leftover() { # kills by pid what the scratch copy left behind; prints the count
  local pids
  pids=$(pgrep -f "$S/examples")
  [ -z "$pids" ] && { echo 0; return; }
  kill -9 $pids 2>/dev/null
  echo $(echo $pids | wc -w)
}
echo '$ bash examples/4.11/exercises/probe-exercise-mutants.sh'
echo "node $(node -v)"
: > "$detail"
{
  $gen list "$root" | python3 -c '
import json, sys
for l in sys.stdin:
    m = json.loads(l)
    if m["id"] % 3: continue
    f = lambda x: str(x).replace("\t", " ").replace("\n", " ")
    print("\x1f".join(f(x) for x in ("g%d" % m["id"], "gen", m["file"], m["line"],
        m["cls"], m.get("skip", ""), m["from"], m["to"])))
'
  $man list "$root" | python3 -c '
import json, sys
for l in sys.stdin:
    m = json.loads(l)
    f = lambda x: str(x).replace("\t", " ").replace("\n", " ")
    print("\x1f".join(f(x) for x in ("m%d" % m["id"], "man", m["file"], m["line"],
        m["cls"], "", m["from"], m["to"])))
'
} > "$S/list.tsv"
: > "$S/verdicts.tsv"
while IFS=$'\x1f' read -r id src file line cls skip from to; do
  verdict=""; how=""; left=0; code=-
  if [ -n "$skip" ]; then
    verdict=skipped; how=$skip
  else
    if [ "$src" = gen ]; then applied=$($gen apply "$root" "$S" "${id#g}")
    else applied=$($man apply "$root" "$S" "${id#m}"); fi
    if [ "$applied" != ok ]; then
      verdict=skipped; how="does not parse"
    else
      ex=$(check_of "$file")
      (cd "$S" && SOLUTION=1 timeout -k 3 15 node \
        "$S/examples/4.11/exercises/ex-$ex/check-$ex.mjs" > "$S/out.txt" 2>&1)
      code=$?
      if [ $code -eq 124 ] || [ $code -eq 137 ]; then verdict=hung
      elif [ $code -ne 0 ]; then verdict=killed
      else verdict=survived; fi
      how="ex-$ex, exit $code"
      left=$(leftover)
      cp "$root/$file" "$S/$file"
    fi
  fi
  [ "$left" -gt 0 ] && how="$how, LEFT $left by pid"
  printf '%s\t%s\t%s\t%s\t%s\t%s\t%s\t%s\n' "$id" "$verdict" "$how" "$file" "$line" \
    "$cls" "$from" "$to" >> "$S/verdicts.tsv"
  echo "$id $verdict ($how) ${file##*/}:$line $cls: $from => $to" >> "$detail"
done < "$S/list.tsv"
node "$root/examples/4.11/exercises/exercise-mutants-report.mjs" "$S/verdicts.tsv" \
  "$root/examples/4.11/exercises/exercise-mutant-reasons.tsv"
for f in $MUTATE_FILES; do
  cmp -s "$root/$f" "$S/$f" || echo "scratch file differs: $f"
done
echo "processes of the probe left: $(pgrep -fc "$S/examples")"
TREE1=$(tree_hash)
[ "$TREE0" = "$TREE1" ] && echo "real tree unchanged: git status, git diff, file hashes"
changed=$(git diff --stat -- acme-orders course book | wc -l)
echo "git diff of acme-orders, course, book: $changed lines"
echo "proof, prototype of os.constants.signals: $(node -e \
  'console.log(Object.getPrototypeOf(require("node:os").constants.signals))')"
