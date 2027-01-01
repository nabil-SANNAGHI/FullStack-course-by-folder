#!/usr/bin/env bash
# file: examples/5.10/exercises/probe-exercise-survivors.sh
# Usage (repository root): bash examples/5.10/exercises/probe-exercise-survivors.sh
# Section 5.10.14: checks the reasons given for the survivors of the exercise mutants
# (exercise-mutant-reasons.tsv). Each variant is applied in a SCRATCH COPY of the
# solutions; 300 seeded random sequences run against the solution and against the
# variant (equivalence-driver.mjs) and the lines are compared: identical lines mean no
# input told them apart; three controls (real bugs) must differ. Nothing in the live tree is written; no port, no clock.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
unset NODE_OPTIONS
cd "$(dirname "$0")/../../.." || exit 1
root=$PWD
S=$(mktemp -d)
mkdir -p "$S/examples/5.10"
cp -a examples/5.10/exercises examples/5.10/solutions "$S/examples/5.10/"
trap 'rm -rf "$S"' EXIT
tree_hash() { (cd "$root" && find examples/5.10/exercises examples/5.10/solutions \
  -type f | sort | xargs md5sum | md5sum | cut -c1-12); }
TREE0=$(tree_hash)
D=$root/examples/5.10/exercises/equivalence-driver.mjs
SP=examples/5.10/solutions/ex-split/split.mts
PR=examples/5.10/solutions/ex-profile/profile.mts
PE=examples/5.10/solutions/ex-peer/peers.mts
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
    echo "$1: $(wc -l < "$4" | tr -d ' ') inputs, same lines as the solution"
  else
    echo "$1: DIFFERENT, the first pair of lines:"
    diff "$4" "$S/mutant.txt" | sed -n '2p;4p' | cut -c1-100 | sed 's/^/  /'
    echo "  lines that differ: $(diff "$4" "$S/mutant.txt" | grep -c '^<')"
  fi
}
echo '$ bash examples/5.10/exercises/probe-exercise-survivors.sh'
echo "node $(node -v)"
driven split $SP > "$S/base-split.txt"
driven profile $PR > "$S/base-profile.txt"
driven profile-node $PR > "$S/base-profile-node.txt"
driven peer $PE > "$S/base-peer.txt"
driven peer-short $PE > "$S/base-peer-short.txt"
echo "--- profile.mts:26, the tie-break of the sort"
for change in 'a[0] <= b[0] ? -1 : 1' 'a[0] < b[0] ? -2 : 1' 'a[0] < b[0] ? -1 : 2' \
  'a[0] < b[0] ? -1 : 0'; do
  edit $PR 'a[0] < b[0] ? -1 : 1' "$change"
  compare "$change" profile $PR "$S/base-profile.txt"
  restore $PR
done
echo "--- peers.mts:7 and :8, the parts compared"
edit $PE 'i < 3' 'i <= 3'
compare "i <= 3, versions of three parts" peer $PE "$S/base-peer.txt"
restore $PE
edit $PE 'i < 3' 'i < 4'
compare "i < 4, versions of three parts" peer $PE "$S/base-peer.txt"
restore $PE
edit $PE '(a[i] ?? 0)' '(a[i] ?? 1)'
compare "a[i] ?? 1, versions of three parts" peer $PE "$S/base-peer.txt"
compare "a[i] ?? 1, versions of one to three parts" peer-short $PE "$S/base-peer-short.txt"
restore $PE
edit $PE '(b[i] ?? 0)' '(b[i] ?? 1)'
compare "b[i] ?? 1, versions of three parts" peer $PE "$S/base-peer.txt"
restore $PE
echo "--- split.mts:14, the parameter reassigned"
edit $SP 'const values = params.filter((p) => typeof p !== "string");' \
  'const values = params.filter((p) => typeof p !== "string");
  params = [];'
compare "params = [] after the filters" split $SP "$S/base-split.txt"
restore $SP
echo "--- profile.mts:13, the g flag"
edit $PR '[^/]+)\//.exec(url)' '[^/]+)\//g.exec(url)'
compare "the g flag on the literal" profile $PR "$S/base-profile.txt"
restore $PR
echo "--- profile.mts:14, match before node:, or node: before match"
node -e '
  const fs = require("fs"); const f = process.argv[1];
  const a = `  if (match !== null) return match[1] as string;\n  if (url.startsWith("node:")) return "node internals";\n`;
  const b = `  if (url.startsWith("node:")) return "node internals";\n  if (match !== null) return match[1] as string;\n`;
  const t = fs.readFileSync(f, "utf8");
  if (t.split(a).length !== 2) { console.log("edit: not exactly once"); process.exit(1); }
  fs.writeFileSync(f, t.replace(a, b));' "$S/$PR"
compare "node: checked first, urls Node produces" profile $PR "$S/base-profile.txt"
compare "node: checked first, with a node: url that holds node_modules/x/" profile-node $PR \
  "$S/base-profile-node.txt"
restore $PR
echo "--- controls: a real bug must be told apart by the same drivers"
edit $PR 'a[0] < b[0] ? -1 : 1' 'a[0] < b[0] ? 1 : -1'
compare "control, ties in the other order" profile $PR "$S/base-profile.txt"
restore $PR
edit $PE 'compare(version, base) < 0;' 'compare(version, base) <= 0;'
compare "control, < accepts its base" peer $PE "$S/base-peer.txt"
restore $PE
edit $SP 'strings.at(-2)' 'strings.at(0)'
compare "control, the first string is the stack" split $SP "$S/base-split.txt"
restore $SP
[ "$TREE0" = "$(tree_hash)" ] && echo "real tree unchanged: file hashes of exercises and solutions"
