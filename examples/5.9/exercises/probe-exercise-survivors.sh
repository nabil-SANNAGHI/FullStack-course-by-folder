#!/usr/bin/env bash
# file: examples/5.9/exercises/probe-exercise-survivors.sh
# Usage (repository root): bash examples/5.9/exercises/probe-exercise-survivors.sh
# Section 5.9.14: checks the reasons given for the survivors of the exercise mutants
# (exercise-mutant-reasons.tsv). Each variant is applied in a SCRATCH COPY of the
# solutions; 300 seeded random sequences run against the solution and against the
# variant (equivalence-driver.mjs) and the lines are compared: identical lines mean no
# input told them apart; three controls (real bugs) must differ. Nothing in the live tree is written; no port, no clock.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
unset NODE_OPTIONS
cd "$(dirname "$0")/../../.." || exit 1
root=$PWD
S=$(mktemp -d)
mkdir -p "$S/examples/5.9"
cp -a examples/5.9/exercises examples/5.9/solutions "$S/examples/5.9/"
trap 'rm -rf "$S"' EXIT
tree_hash() { (cd "$root" && find examples/5.9/exercises examples/5.9/solutions \
  -type f | sort | xargs md5sum | md5sum | cut -c1-12); }
TREE0=$(tree_hash)
D=$root/examples/5.9/exercises/equivalence-driver.mjs
EN=examples/5.9/solutions/ex-version/envelope.mts
RT=examples/5.9/solutions/ex-retry/retrying.mts
CS=examples/5.9/solutions/ex-dedupe/consumer.mts
edit() { # edit <file> <from> <to>: the text must be in the file exactly once
  node -e '
    const fs = require("fs"); const [f, a, b] = process.argv.slice(1);
    const t = fs.readFileSync(f, "utf8"); const i = t.indexOf(a);
    if (i < 0 || t.indexOf(a, i + 1) >= 0) { console.log("edit: not exactly once"); process.exit(1); }
    fs.writeFileSync(f, t.slice(0, i) + b + t.slice(i + a.length));' "$S/$1" "$2" "$3"
}
restore() { cp "$root/$1" "$S/$1"; }
driven() { node "$D" "$1" "$S/$2"; } # driven <kind> <file>
compare() { # compare <label> <kind> <file> <base output>
  driven "$2" "$3" > "$S/mutant.txt"
  if cmp -s "$4" "$S/mutant.txt"; then
    echo "$1: $(wc -l < "$4" | tr -d ' ') sequences, same lines as the solution"
  else
    echo "$1: DIFFERENT, the first pair of lines:"
    diff "$4" "$S/mutant.txt" | sed -n '2p;4p' | cut -c1-100 | sed 's/^/  /'
    echo "  lines that differ: $(diff "$4" "$S/mutant.txt" | grep -c '^<')"
  fi
}
echo '$ bash examples/5.9/exercises/probe-exercise-survivors.sh'
echo "node $(node -v)"
driven envelope $EN > "$S/base-envelope.txt"
driven retry $RT > "$S/base-retry.txt"
driven dedupe $CS > "$S/base-dedupe.txt"
echo "--- envelope.mts:29, a meta that is not an object"
edit $EN 'isObject(message["meta"]) ? message["meta"] : {}' \
  '(message["meta"] ?? {}) as Record<string, unknown>'
compare "meta read as it is, null and undefined made {}" envelope $EN "$S/base-envelope.txt"
restore $EN
echo "--- retrying.mts:26, the last attempt"
edit $RT 'attempt === attempts' 'attempt >= attempts'
compare ">= instead of ===, attempts 1 to 6" retry $RT "$S/base-retry.txt"
restore $RT
echo "--- consumer.mts:25, the oldest id forgotten"
edit $CS 'if (seen.size > maxSeen)' 'while (seen.size > maxSeen)'
compare "while instead of if, maxSeen 1 to 3, runs held" dedupe $CS "$S/base-dedupe.txt"
restore $CS
echo "--- controls: a real bug must be told apart by the same driver"
edit $CS 'seen.size > maxSeen' 'seen.size >= maxSeen'
compare "control, >= in the bound" dedupe $CS "$S/base-dedupe.txt"
restore $CS
edit $RT 'attempt === attempts' 'attempt === attempts - 1'
compare "control, one attempt too few" retry $RT "$S/base-retry.txt"
restore $RT
edit $EN 'typeof tenant !== "string" || tenant === ""' 'typeof tenant !== "string"'
compare "control, an empty tenant accepted" envelope $EN "$S/base-envelope.txt"
restore $EN
[ "$TREE0" = "$(tree_hash)" ] && echo "real tree unchanged: file hashes of exercises and solutions"
