#!/usr/bin/env bash
# file: examples/5.8/exercises/probe-exercise-mutants.sh
# Usage (repository root): bash examples/5.8/exercises/probe-exercise-mutants.sh [detail]
# Section 5.8.14: one deliberate bug at a time in a solution, applied in a SCRATCH COPY
# (scratch.sh: the live acme-orders sources, the exercises and the solutions, with links
# to the installed packages); the mutant is compiled there (`tsc --noCheck`, as `npm run
# build:nest` does; a build that exits with an error skips the mutant), and the
# exercise's compiled check must fail, or the mutant is a survivor (the check is too weak)
# unless `tsc` (the type check, run only for such mutants) refuses it: verdict `typed`,
# counted apart. Two sources: EVERY candidate of the generator (../mutate.mjs, through
# MUTATE_FILES; its default skips the classes string, return and statements swapped) and
# the hand-written list (manual-mutants.mjs). It reads the LIVE solutions. Each check runs
# under `timeout -k 3 15`: exit 124 (or 137, the kill) is a hung mutant, counted apart.
# After every mutant the processes whose command line holds the scratch folder are listed,
# killed by pid and counted. Never run two copies at once. The end shows the real tree is
# unchanged (hashes, git status).
cd "$(dirname "$0")/../../.." || exit 1
detail=${1:-/dev/null}
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
unset NODE_OPTIONS
source examples/5.8/exercises/scratch.sh   # sets root
S0=examples/5.8/solutions
export MUTATE_FILES="$S0/ex-cap/capped-queue.mts $S0/ex-priority/priority-queue.mts \
$S0/ex-renew/renewable-lock.mts $S0/ex-tick/ticks.mts \
$S0/ex-failed-page/failed-page.mts $S0/ex-replay/replay.mts"
# the two queue copies are mutated only in `add` (the priority copy only below its
# `closed` check): the rest is Section 5.8.3's queue
line_of() { grep -n "$2" "$1" | head -1 | cut -d: -f1; }
Q1=$S0/ex-cap/capped-queue.mts
Q2=$S0/ex-priority/priority-queue.mts
export MUTATE_MIN_LINE="{\"$Q1\": $(line_of $Q1 'async add('), \
\"$Q2\": $(($(line_of $Q2 'if (closed) throw new Error(\"the queue is closed\")') + 1))}"
export MUTATE_MAX_LINE="{\"$Q1\": $(($(line_of $Q1 '^    process(name') - 1)), \
\"$Q2\": $(($(line_of $Q2 '^    process(name') - 1))}"
gen="node --disable-warning=ExperimentalWarning $root/examples/5.8/mutate.mjs"
man="node $root/examples/5.8/exercises/manual-mutants.mjs"
make_scratch
trap 'rm -rf "$S"' EXIT
tree_hash() { (cd "$root" && { git status --porcelain -- acme-orders course book; \
  git diff -- acme-orders course book; \
  find examples/5.8/exercises examples/5.8/solutions -type f | sort | xargs md5sum; \
  } | md5sum | cut -c1-12); }
TREE0=$(tree_hash)
check_of() { # the exercise a solution file belongs to
  case $1 in
    *ex-cap/*) echo cap ;; *ex-priority/*) echo priority ;;
    *ex-renew/*) echo renew ;; *ex-tick/*) echo tick ;;
    *ex-failed-page/*) echo failed-page ;; *ex-replay/*) echo replay ;;
  esac
}
leftover() { # kills by pid what the scratch copy left behind; prints the count
  local pids
  pids=$(pgrep -f "$S/acme-orders/.exdist")
  [ -z "$pids" ] && { echo 0; return; }
  kill -9 $pids 2>/dev/null
  echo $(echo $pids | wc -w)
}
echo '$ bash examples/5.8/exercises/probe-exercise-mutants.sh'
echo "node $(node -v)"
# a list that fails to build stops the probe (an edit that is not in a file exactly once)
$man list "$root" > "$S/manual.jsonl" || { echo "manual-mutants.mjs list failed"; exit 1; }
$gen list "$root" > "$S/generated.jsonl" || { echo "mutate.mjs list failed"; exit 1; }
: > "$detail"
{
  python3 -c '
import json, sys
for l in sys.stdin:
    m = json.loads(l)
    f = lambda x: str(x).replace("\t", " ").replace("\n", " ")
    print("\x1f".join(f(x) for x in ("g%d" % m["id"], "gen", m["file"], m["line"],
        m["cls"], m.get("skip", ""), m["from"], m["to"])))
' < "$S/generated.jsonl"
  python3 -c '
import json, sys
for l in sys.stdin:
    m = json.loads(l)
    f = lambda x: str(x).replace("\t", " ").replace("\n", " ")
    print("\x1f".join(f(x) for x in ("m%d" % m["id"], "man", m["file"], m["line"],
        m["cls"], "", m["from"], m["to"])))
' < "$S/manual.jsonl"
} > "$S/list.tsv"
: > "$S/verdicts.tsv"
while IFS=$'\x1f' read -r id src file line cls skip from to; do
  verdict=""; how=""; left=0; code=-
  if [ -n "$skip" ]; then
    verdict=skipped; how=$skip
  else
    if [ "$src" = gen ]; then applied=$($gen apply "$root" "$S" "${id#g}")
    else applied=$($man apply "$root" "$S" "${id#m}"); fi
    built=0
    if [ "$applied" = ok ]; then
      build --noCheck > "$S/build.txt" 2>&1
      built=$?
    fi
    if [ "$applied" != ok ]; then
      verdict=skipped; how="does not parse"
    elif [ $built -ne 0 ]; then
      verdict=skipped; how="the build exits with an error"
      cp "$root/$file" "$S/$file"
    else
      ex=$(check_of "$file")
      (cd "$S" && SOLUTION=1 timeout -k 3 15 node \
        "$X/exercises/ex-$ex/check-$ex.mjs" > "$S/out.txt" 2>&1)
      code=$?
      if [ $code -eq 124 ] || [ $code -eq 137 ]; then verdict=hung
      elif [ $code -ne 0 ]; then verdict=killed
      else
        # the check passed: does the type check (a gate of its own) refuse the mutant?
        if (cd "$S" && "$root/node_modules/.bin/tsc" -p examples/tsconfig.nest.json \
          > "$S/types.txt" 2>&1); then verdict=survived; else verdict=typed; fi
      fi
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
[ "$detail" != /dev/null ] && cp "$S/verdicts.tsv" "$detail.tsv"
node "$root/examples/5.8/exercises/exercise-mutants-report.mjs" "$S/verdicts.tsv" \
  "$root/examples/5.8/exercises/exercise-mutant-reasons.tsv"
for f in $MUTATE_FILES; do
  cmp -s "$root/$f" "$S/$f" || echo "scratch file differs: $f"
done
echo "processes of the probe left: $(pgrep -fc "$S/acme-orders/.exdist")"
TREE1=$(tree_hash)
[ "$TREE0" = "$TREE1" ] && echo "real tree unchanged: git status, git diff, file hashes"
echo "strict pgrep after the probe:"
pgrep -f '^[^ ]*node .*examples/5.8/'
IGNORE='process.on("SIGTERM", () => {}); setInterval(() => {}, 1000)'
code=$( { timeout -k 1 1 node -e "$IGNORE"; echo $?; } 2> /dev/null | tail -1 )
echo "proof of the -k kill: a node that ignores SIGTERM, under timeout -k 1 1: exit $code"
