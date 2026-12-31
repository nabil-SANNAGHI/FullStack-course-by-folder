#!/usr/bin/env bash
# file: examples/5.8/exercises/probe-exercise-survivors.sh
# Usage (repository root): bash examples/5.8/exercises/probe-exercise-survivors.sh
# Section 5.8.14: checks the reasons given for the survivors of the exercise mutants
# (exercise-mutant-reasons.tsv). Each variant is applied in a SCRATCH COPY (scratch.sh)
# and compiled there. Equivalent mutants: 300 seeded random sequences give the same
# lines as the solution (equivalence-driver.mjs). The `||` mutant differs for NaN. The
# interval delay: the check of ex-tick is run on the mutants. Nothing in the live tree is written.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
unset NODE_OPTIONS
cd "$(dirname "$0")/../../.." || exit 1
source examples/5.8/exercises/scratch.sh
export SOLUTION=1
make_scratch
tree_hash() { (cd "$root" && find examples/5.8/exercises examples/5.8/solutions -type f \
  | sort | xargs md5sum | md5sum | cut -c1-12); }
TREE0=$(tree_hash)
trap 'rm -rf "$S"' EXIT
D=$root/examples/5.8/exercises/equivalence-driver.mjs
PQ=examples/5.8/solutions/ex-priority/priority-queue.mts
RL=examples/5.8/solutions/ex-renew/renewable-lock.mts
TK=examples/5.8/solutions/ex-tick/ticks.mts
edit() { # edit <file> <from> <to>: the text must be in the file exactly once
  node -e '
    const fs = require("fs"); const [f, a, b] = process.argv.slice(1);
    const t = fs.readFileSync(f, "utf8"); const i = t.indexOf(a);
    if (i < 0 || t.indexOf(a, i + 1) >= 0) { console.log("edit: not exactly once"); process.exit(1); }
    fs.writeFileSync(f, t.slice(0, i) + b + t.slice(i + a.length));' "$S/$1" "$2" "$3"
}
restore() { cp "$root/$1" "$S/$1"; }
driven() { # driven <kind> <module>: the lines of the driver
  (cd "$S" && node "$D" "$1" "$X/solutions/$2")
}
compare() { # compare <label> <kind> <module> <base file>
  driven "$2" "$3" > "$S/mutant.txt"
  if cmp -s "$4" "$S/mutant.txt"; then
    echo "$1: $(wc -l < "$4" | tr -d ' ') sequences, same lines as the solution"
  else
    echo "$1: DIFFERENT, the first pair of lines:"
    diff "$4" "$S/mutant.txt" | sed -n '2p;4p' | sed 's/^/  /'
    echo "  lines that differ: $(diff "$4" "$S/mutant.txt" | grep -c '^<')"
  fi
}
echo '$ bash examples/5.8/exercises/probe-exercise-survivors.sh'
echo "node $(node -v)"
build --noCheck || { echo "build failed"; exit 1; }
driven priority ex-priority/priority-queue.mjs > "$S/base-priority.txt"
driven nan ex-priority/priority-queue.mjs > "$S/base-nan.txt"
driven renew ex-renew/renewable-lock.mjs > "$S/base-renew.txt"
echo "--- priority-queue.mts:107, the insertion"
OLD=$'      const at = waiting.findIndex((other) => other.priority > priority);\n      if (at === -1) waiting.push(record);\n      else waiting.splice(at, 0, record);\n'
edit $PQ "$OLD" $'      waiting.push(record);\n      waiting.sort((a, b) => a.priority - b.priority);\n'
build --noCheck > /dev/null
compare "push then sort" priority ex-priority/priority-queue.mjs "$S/base-priority.txt"
restore $PQ
edit $PQ "$OLD" $'      const at = waiting.findLastIndex((other) => other.priority <= priority);\n      waiting.splice(at + 1, 0, record);\n'
build --noCheck > /dev/null
compare "findLastIndex" priority ex-priority/priority-queue.mjs "$S/base-priority.txt"
restore $PQ
echo "--- priority-queue.mts:101, ?? 0 against || 0"
edit $PQ 'addOptions.priority ?? 0' 'addOptions.priority || 0'
build --noCheck > /dev/null
compare "|| 0, priorities undefined and -2 to 2" priority ex-priority/priority-queue.mjs \
  "$S/base-priority.txt"
compare "|| 0, with NaN among the priorities" nan ex-priority/priority-queue.mjs \
  "$S/base-nan.txt"
restore $PQ
echo "--- renewable-lock.mts:30 and :27"
edit $RL $'const current = held.get(name);\n          if (current?.holder' \
  $'const current = [...held.values()].find((x) => x.holder === holder);\n          if (current?.holder'
build --noCheck > /dev/null
compare "entry found by holder, not by name" renew ex-renew/renewable-lock.mjs \
  "$S/base-renew.txt"
restore $RL
edit $RL 'if (held.get(name)?.holder === holder) held.delete(name);' \
  'if (held.get(name)?.holder === holder) held.get(name)!.expiresAt = 0;'
build --noCheck > /dev/null
compare "release sets the expiry to 0" renew ex-renew/renewable-lock.mjs "$S/base-renew.txt"
restore $RL
echo "--- ticks.mts:50, the interval delay"
runtick() { (cd "$S" && timeout -k 3 60 node "$X/exercises/ex-tick/check-tick.mjs" 2>&1 |
  grep -E '^(PASS|FAIL:)'); }
for ms in 3599999 60000; do
  edit $TK '@Interval("poll", 3_600_000)' "@Interval(\"poll\", $ms)"
  build --noCheck > /dev/null
  echo "delay $ms: $(runtick)"
  restore $TK
done
[ "$TREE0" = "$(tree_hash)" ] && echo "real tree unchanged: file hashes of exercises and solutions"
