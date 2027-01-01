#!/usr/bin/env bash
# file: examples/5.9/exercises/probe-exercise-mutants.sh
# Usage (repository root): bash examples/5.9/exercises/probe-exercise-mutants.sh [detail]
# Section 5.9.14: one deliberate bug at a time in a solution, applied in a SCRATCH COPY
# of examples/5.9/exercises and examples/5.9/solutions (Node runs the .mts files as they
# are, so nothing is built); the exercise's check must fail, or the mutant is a survivor
# (the check is too weak) unless `tsc` (the type check, run only for such mutants)
# refuses it: verdict `typed`, counted apart. Two sources: EVERY candidate of the
# generator (../mutate.mjs, through MUTATE_FILES; its default skips the classes string,
# return and statements swapped) and the hand-written list (manual-mutants.mjs). It reads
# the LIVE solutions. Each check runs under `timeout -k 3 15`: exit 124 (or 137, the
# kill) is a hung mutant, counted apart. After every mutant the processes whose command
# line holds the scratch folder are listed, killed by pid and counted. No check opens a
# port. Never run two copies at once. The end shows the real tree is unchanged (hashes,
# git status).
cd "$(dirname "$0")/../../.." || exit 1
detail=${1:-/dev/null}
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
unset NODE_OPTIONS
root=$PWD
S0=examples/5.9/solutions
export MUTATE_FILES="$S0/ex-ready/readiness.mts $S0/ex-version/envelope.mts \
$S0/ex-retry/retrying.mts $S0/ex-codes/translate.mts $S0/ex-dedupe/consumer.mts \
$S0/ex-deadline/deadline.mts"
gen="node --disable-warning=ExperimentalWarning $root/examples/5.9/mutate.mjs"
man="node $root/examples/5.9/exercises/manual-mutants.mjs"
S=$(mktemp -d)
mkdir -p "$S/examples/5.9"
cp -a examples/5.9/exercises examples/5.9/solutions "$S/examples/5.9/"
ln -s "$root/node_modules" "$S/node_modules"
cat > "$S/tsconfig.json" <<JSON
{ "extends": "$root/acme-orders/tsconfig.json", "include": ["examples/5.9/**/*.mts"],
  "exclude": [] }
JSON
trap 'rm -rf "$S"' EXIT
tree_hash() { (cd "$root" && { git status --porcelain -- acme-orders course book; \
  git diff -- acme-orders course book; \
  find examples/5.9/exercises examples/5.9/solutions -type f | sort | xargs md5sum; \
  } | md5sum | cut -c1-12); }
TREE0=$(tree_hash)
check_of() { # the exercise a solution file belongs to
  case $1 in
    *ex-ready/*) echo ready ;; *ex-version/*) echo version ;;
    *ex-retry/*) echo retry ;; *ex-codes/*) echo codes ;;
    *ex-dedupe/*) echo dedupe ;; *ex-deadline/*) echo deadline ;;
  esac
}
leftover() { # kills by pid what the scratch copy left behind; prints the count
  local pids
  pids=$(pgrep -f "$S/examples/5.9")
  [ -z "$pids" ] && { echo 0; return; }
  kill -9 $pids 2>/dev/null
  echo $(echo $pids | wc -w)
}
echo '$ bash examples/5.9/exercises/probe-exercise-mutants.sh'
echo "node $(node -v)"
# a list that fails stops the probe (an edit that is not in a file exactly once)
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
    if [ "$applied" != ok ]; then
      verdict=skipped; how="does not parse"
    else
      ex=$(check_of "$file")
      (cd "$S" && SOLUTION=1 timeout -k 3 15 node \
        "examples/5.9/exercises/ex-$ex/check-$ex.mts" > "$S/out.txt" 2>&1)
      code=$?
      if [ $code -eq 124 ] || [ $code -eq 137 ]; then verdict=hung
      elif [ $code -ne 0 ]; then verdict=killed
      else
        # the check passed: does the type check (a gate of its own) refuse the mutant?
        if (cd "$S" && "$root/node_modules/.bin/tsc" -p tsconfig.json \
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
node "$root/examples/5.9/exercises/exercise-mutants-report.mjs" "$S/verdicts.tsv" \
  "$root/examples/5.9/exercises/exercise-mutant-reasons.tsv"
for f in $MUTATE_FILES; do
  cmp -s "$root/$f" "$S/$f" || echo "scratch file differs: $f"
done
echo "processes of the probe left: $(pgrep -fc "$S/examples/5.9")"
TREE1=$(tree_hash)
[ "$TREE0" = "$TREE1" ] && echo "real tree unchanged: git status, git diff, file hashes"
echo "strict pgrep after the probe:"
pgrep -f '^[^ ]*node .*examples/5.9/'
IGNORE='process.on("SIGTERM", () => {}); setInterval(() => {}, 1000)'
code=$( { timeout -k 1 1 node -e "$IGNORE"; echo $?; } 2> /dev/null | tail -1 )
echo "proof of the -k kill: a node that ignores SIGTERM, under timeout -k 1 1: exit $code"
