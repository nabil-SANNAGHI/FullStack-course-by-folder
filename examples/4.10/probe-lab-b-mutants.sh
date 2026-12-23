#!/usr/bin/env bash
# file: examples/4.10/probe-lab-b-mutants.sh
# Mutants of Lab B (Section 4.10.12): one deliberate bug each, applied in a SCRATCH COPY
# of acme-orders (made here with a node_modules link), never in the repository. The four
# Lab B test files must fail, or the mutant is a survivor. A survivor in the demo-only
# files (leaky-server.mts) is also run against the demo script. A mutant that hangs is
# ended by `timeout` (exit 124); after EVERY mutant the script lists the processes whose
# working directory is the scratch copy, kills them by pid and reports them, and counts
# what the run left in the scratch temp folder (TMPDIR points there). Run from the
# repository root, after probe-lab-b.sh (it compares the demo with the saved output).
# Never run two copies at once. The last lines check that the real tree is unchanged.
# Ports 3685 and 3686 must be free.
repo=$(cd "$(dirname "$0")/../.." && pwd)
cd "$repo" || exit 1
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
[ -f examples/4.10/lab-b-demo-output.txt ] ||
  { echo "run examples/4.10/probe-lab-b.sh first: it saves the demo output"; exit 1; }
for p in 3685 3686; do
  [ "$(curl -s -o /dev/null -m 2 -w '%{http_code}' http://127.0.0.1:$p/)" = 000 ] ||
    { echo "port $p is in use"; exit 1; }
done
S=$(mktemp -d)
export TMPDIR=$S/tmp
mkdir -p $TMPDIR $S/acme-orders $S/examples/4.10
for f in package.json tsconfig.json src server; do cp -r acme-orders/$f $S/acme-orders/; done
cp examples/4.10/lab-b-demo.sh $S/examples/4.10/
ln -s $repo/acme-orders/node_modules $S/acme-orders/node_modules
BK=$S/original
mkdir -p $BK
A=$S/acme-orders
HS=server/src/diag/heap-summary.mts
CS=server/src/diag/cpu-summary.mts
CLI=server/bin/diag-summary.mts
LH=server/test/fixtures/leaky-handlers.mts
LS=server/test/fixtures/leaky-server.mts
TH=server/test/heap-summary.test.mts
TC=server/test/cpu-summary.test.mts
TI=server/test/diag-summary-cli.test.mts
TL=server/test/leaky-handlers.test.mts
FILES="$HS $CS $CLI $LH $LS $TH $TC $TI $TL"
for f in $FILES; do mkdir -p $BK/$(dirname $f); cp $A/$f $BK/$f; done
cd $A || exit 1
lab_hash() { (cd $repo && md5sum $(for f in $FILES; do echo acme-orders/$f; done) \
  | md5sum | cut -c1-12); }
tree_hash() { (cd $repo && { git status --porcelain -- acme-orders; \
  git diff -- acme-orders; } | md5sum | cut -c1-12); }
LAB0=$(lab_hash); TREE0=$(tree_hash)
trap 'rm -rf "$S"' EXIT
restore() { for f in $FILES; do cp $BK/$f $A/$f; done; }
total=0; survived=0; leaks=0; names=(); demo_caught=0
TESTS="$TH $TC $TI $TL"
DEMO_OUT=$repo/examples/4.10/lab-b-demo-output.txt

mutate() { # file, old text, new text: fail loudly when the old text is not there
  python3 - "$1" "$2" "$3" <<'PY'
import sys
path, old, new = sys.argv[1:4]
text = open(path).read()
if text.count(old) != 1:
    sys.exit(f"pattern not found exactly once: {old}")
open(path, "w").write(text.replace(old, new))
PY
}
leftover() { # kills by pid what the run left behind; prints how many
  local pids="" pid
  for pid in $(pgrep -x node); do
    case "$(readlink /proc/$pid/cwd 2>/dev/null)" in $S*) pids="$pids $pid";; esac
  done
  [ -z "$pids" ] && { echo 0; return; }
  kill -9 $pids 2>/dev/null
  echo $(echo $pids | wc -w)
}
apply() { # label, then (file, old, new) triples; returns 1 on a bad pattern
  local label=$1; shift
  restore
  while [ $# -ge 3 ]; do mutate "$1" "$2" "$3" || { echo "BAD PATTERN: $label"; return 1; }
    shift 3; done
}
execute() { # sets code, failed, cancelled, limit, left, junk
  rm -rf $TMPDIR; mkdir -p $TMPDIR
  timeout -k 5 ${LIMIT:-60} env -u NODE_OPTIONS node --test $TESTS > $S/out.txt 2>&1
  code=$?
  failed=$(grep -E '^ℹ fail ' $S/out.txt | grep -oE '[0-9]+$')
  cancelled=$(grep -E '^ℹ cancelled ' $S/out.txt | grep -oE '[0-9]+$')
  limit=$(grep -c 'timed out after' $S/out.txt)
  left=$(leftover)
  junk=$(ls $TMPDIR | wc -l)
}
demo_differs() { # the demo, from the scratch copy, against the saved output
  rm -rf $TMPDIR; mkdir -p $TMPDIR
  (cd $S && timeout 90 bash examples/4.10/lab-b-demo.sh 2>&1 | grep -v '^sample:' \
    | sed -E 's#[^ ]*/tmp\.[A-Za-z0-9]+#<tmp>#g' > $S/demo.txt)
  leftover > /dev/null
  djunk=$(ls -d $TMPDIR/tmp.* 2> /dev/null | wc -l) # its own folder is removed on exit
  ! diff -q <(tail -n +2 $DEMO_OUT) $S/demo.txt > /dev/null
}
run() {
  local label=$1 mode=${DEMO:-no}
  # QUICK=1 (exploring only, never saved): skip the slow demo and hang mutants
  [ -n "${QUICK:-}" ] && { [ "$mode" = demo ] || [ -n "${LIMIT:-}" ]; } && return
  apply "$@" || return
  execute
  total=$((total + 1))
  local note=""
  [ "$limit" -gt 0 ] && note="$note, 30 s limit"
  [ "$left" -gt 0 ] && { note="$note, LEFT $left by pid"; leaks=$((leaks + 1)); }
  [ "$junk" -gt 0 ] && note="$note, $junk temp left"
  if [ $code -eq 124 ] || [ $code -eq 137 ]; then
    echo "killed (exit $code$note): $label"
  elif [ "${failed:-0}" -gt 0 ] || [ "${cancelled:-0}" -gt 0 ]; then
    local c=""; [ "${cancelled:-0}" -gt 0 ] && c=", $cancelled cancelled"
    echo "killed (${failed:-0} failed$c$note): $label"
  else
    survived=$((survived + 1)); names+=("$label")
    djunk=0
    if [ "$mode" = demo ] && demo_differs; then
      demo_caught=$((demo_caught + 1)); names[-1]="$label [demo differs]"
      echo "SURVIVED the tests, the demo differs$([ $djunk -gt 0 ] && echo ", $djunk demo folders left"): $label"
    else
      echo "SURVIVED$note$([ $djunk -gt 0 ] && echo ", $djunk demo folders left"): $label"
    fi
  fi
}
reason() { # a survivor's true reason (written after reading the first run)
  case "$1" in
    "cpu parse: no id needed"|"cpu parse: functionName not needed")
      echo "equivalent: the next test (typeof of the property) fails for a missing" \
        "property too; the in-check is there for TypeScript's narrowing" ;;
    "layout error is a plain Error")
      echo "still the class the tests name: nothing asks what it extends" ;;
    "bucket not emptied")
      echo "no test or random graph (30 of them) tells it apart: a vertex handled" \
        "twice gets the same idom on every graph tried (not proven equivalent)" ;;
    "node 1 skipped in the main loop")
      echo "node 1 hangs directly below the root, the only object that can dominate" \
        "it, and the root is also the starting value" ;;
    "path links not compressed")
      echo "the same answers in more time (a worst case), and no test or demo" \
        "measures time" ;;
    "cli: unknown option not refused")
      echo "the replacement drops the unknown-option check, but a bad option leaves" \
        "no command, so usage and exit 2 follow anyway" ;;
    "timer cleared with clearTimeout")
      echo "equivalent: Node.js lets clearTimeout clear an interval (the leak test" \
        "passes with it)" ;;
    "records without the fake token")
      echo "the token text is also a literal in the test's own source, so it is in" \
        "the heap anyway; nothing asserts the field" ;;
    "record without its lines")
      echo "only the size of a record changes: the tests count records, not bytes" ;;
    "reset leaves the timer set")
      echo "clearInterval already dropped each callback, so the live count stays 0" \
        "and only an empty set grows (an inference from this result)" ;;
    "test: 20 requests")
      echo "20 is still above the bound of 10: the number of requests is a choice" ;;
    "test: the warning listener never removed")
      echo "the listeners pile up only inside one test file's process, and no" \
        "assertion counts them" ;;
    "spawn timeout removed, cli ends at once (no difference)")
      echo "the child ends by itself; the timeout matters only when a bug makes it" \
        "hang (the pair of hang mutants below shows that)" ;;
    *"folder not removed by its test"|"cli names test: folder not removed")
      echo "no test can assert its own cleanup; the temp count after the run shows the leak" ;;
    "server: the token logged")
      echo "the logger redacts the key token (Section 4.8.7): the line shows" \
        "[redacted], and the demo's search for the token finds nothing" ;;
    "server: endpoint started although not enabled")
      echo "the demo always sets DIAG_ENABLED=true: no run without it was made" ;;
    "server: bad configuration exits 0"|"server: any error treated as a configuration error")
      echo "the demo starts only with a valid configuration" ;;
    "server: POST served as GET")
      echo "the demo sends only GET to the app" ;;
    "server: unknown route answers 204")
      echo "the demo's readiness probe asks /, and 404 or 204 both mean the app is up" ;;
    "server: wrong shape served")
      echo "the demo asks /leak/cache only; the array shape leaks and is fixed the" \
        "same way, so the output is the same" ;;
    "server: loop probe replaced by a constant")
      echo "the demo never calls /debug/loop" ;;
    "server: sampler of capacity 0"|"server: sampler interval 5 ms")
      echo "the demo never calls /debug/memory" ;;
    *"[demo differs]")
      echo "no test starts the server; the demo's saved output differs under this mutant" ;;
    *) echo "NO REASON YET" ;;
  esac
}

echo '$ bash examples/4.10/probe-lab-b-mutants.sh'
echo "-- baseline: the four files unmutated"
restore; execute
echo "baseline: $(grep -E '^ℹ pass ' $S/out.txt), $(grep -E '^ℹ fail ' $S/out.txt)," \
  "temp entries left $junk, processes left $left"

echo "-- heap-summary.mts: the layout check"
run "node stride 5" $HS 'const STRIDE = NODE_FIELDS.length;' 'const STRIDE = 5;'
run "node stride 7" $HS 'const STRIDE = NODE_FIELDS.length;' 'const STRIDE = 7;'
run "node field list without detachedness" $HS ', "detachedness"];' '];'
run "node field check removed" $HS \
  '  if (!same(meta["node_fields"], NODE_FIELDS)) throw new SnapshotLayoutError("nodes");' ''
run "edge field check removed" $HS \
  '  if (!same(meta["edge_fields"], EDGE_FIELDS)) throw new SnapshotLayoutError("edges");' ''
run "node field check ignores the order" $HS \
  'v.length === want.length && v.every((x, i) => x === want[i])' \
  'v.length === want.length && v.every((x) => want.includes(x))'
run "node field check ignores the length" $HS \
  'v.length === want.length && v.every((x, i) => x === want[i])' \
  'v.every((x, i) => x === want[i])'
run "non-object accepted as a snapshot" $HS \
  'if (!isObj(value) || !isObj(value["snapshot"])) {' 'if (!isObj(value["snapshot"])) {'
run "missing meta accepted" $HS \
  '  if (!isObj(meta)) throw new SnapshotLayoutError("meta");' ''
run "type lists unchecked" $HS \
  '  if (!isStrs(nodeTypes) || !isStrs(edgeTypes)) throw new SnapshotLayoutError("types");' ''
run "arrays unchecked" $HS \
  '  if (!isNums(nodes) || !isNums(edges) || !isStrs(strings)) {
    throw new SnapshotLayoutError("arrays");
  }' ''
run "arrays checked loosely (any array)" $HS 'Array.isArray(v) && v.every((x) => typeof x === "number")' 'Array.isArray(v)'
run "layout error is a plain Error" $HS 'class SnapshotLayoutError extends Error' 'class SnapshotLayoutError extends RangeError'
run "layout error named Error" $HS 'this.name = "SnapshotLayoutError";' ''
run "layout error message without the prefix" $HS 'super(`unknown snapshot layout: ${detail}`);' 'super(detail);'
run "readSnapshot parses an empty object" $HS 'JSON.parse(readFileSync(file, "utf8"))' 'JSON.parse("{}")'

echo "-- heap-summary.mts: edges and sizes"
run "edge type read from the name field" $HS 's.edges[edge * 3] ?? -1' 's.edges[edge * 3 + 1] ?? -1'
run "edge target read from the name field" $HS 's.edges[edge * 3 + 2] ?? 0) / STRIDE' 's.edges[edge * 3 + 1] ?? 0) / STRIDE'
run "edge target not divided by the stride" $HS 's.edges[edge * 3 + 2] ?? 0) / STRIDE' 's.edges[edge * 3 + 2] ?? 0) / 1'
run "weak edges counted" $HS 'new Set([s.edgeTypes.indexOf("weak"), s.edgeTypes.indexOf("shortcut")])' 'new Set([s.edgeTypes.indexOf("shortcut")])'
run "shortcut edges counted" $HS 'new Set([s.edgeTypes.indexOf("weak"), s.edgeTypes.indexOf("shortcut")])' 'new Set([s.edgeTypes.indexOf("weak")])'
run "no edge dropped" $HS 'new Set([s.edgeTypes.indexOf("weak"), s.edgeTypes.indexOf("shortcut")])' 'new Set<number>()'
run "hidden edges dropped, weak kept" $HS 'new Set([s.edgeTypes.indexOf("weak"), s.edgeTypes.indexOf("shortcut")])' 'new Set([s.edgeTypes.indexOf("hidden"), s.edgeTypes.indexOf("shortcut")])'
run "edge count read from the size field" $HS 's.nodes[i * STRIDE + 4] ?? 0' 's.nodes[i * STRIDE + 3] ?? 0'
run "node type read from the name field" $HS 's.nodeTypes[s.nodes[v * STRIDE] ?? 0]' 's.nodeTypes[s.nodes[v * STRIDE + 1] ?? 0]'
run "node name read from the id field" $HS 's.strings[s.nodes[v * STRIDE + 1] ?? 0]' 's.strings[s.nodes[v * STRIDE + 2] ?? 0]'
run "shallow size read from the id field" $HS 'vertex.map((v) => s.nodes[v * STRIDE + 3] ?? 0)' 'vertex.map((v) => s.nodes[v * STRIDE + 2] ?? 0)'

echo "-- heap-summary.mts: names (never string text)"
run "string text printed" $HS 'TEXTLIKE.has(type) || name === "" ?' 'name === "" ?'
run "unnamed objects shown as an empty name" $HS 'TEXTLIKE.has(type) || name === "" ?' 'TEXTLIKE.has(type) ?'
run "regexp text printed" $HS '"number",
  "regexp", "symbol"' '"number",
  "symbol"'
run "symbol text printed" $HS '"regexp", "symbol", "bigint"' '"regexp", "bigint"'
run "bigint text printed" $HS '"regexp", "symbol", "bigint"' '"regexp", "symbol"'
run "number nodes named by their text" $HS '"sliced string", "number",' '"sliced string",'
run "sliced strings named by their text" $HS '"concatenated string", "sliced string"' '"concatenated string"'
run "concatenated strings named by their text" $HS '"concatenated string", "sliced string"' '"sliced string"'
run "closures named like objects" $HS 'const code = type === "closure" || type === "code";' 'const code = false;'
run "code named like objects" $HS 'const code = type === "closure" || type === "code";' 'const code = type === "closure";'
run "closures not told apart from code" $HS 'const code = type === "closure" || type === "code";' 'const code = type === "code";'
run "closure suffix without the type" $HS 'code ? `${name} (${type})` : name' 'code ? `${name} (closure)` : name'

echo "-- heap-summary.mts: dominators and retained sizes"
run "retained size not summed up" $HS '    retained[idom[i] as number]! += retained[i] as number;' ''
run "retained size summed into the root only" $HS '    retained[idom[i] as number]! += retained[i] as number;' '    retained[0]! += retained[i] as number;'
run "retained summed in the wrong direction" $HS 'for (let i = vertex.length - 1; i >= 1; i--) {
    retained[idom' 'for (let i = 1; i < vertex.length; i++) {
    retained[idom'
run "dominator taken to be the tree parent" $HS 'idom[v] = (semi[u] as number) < (semi[v] as number) ? u : p;' 'idom[v] = p;'
run "dominator taken to be the semidominator" $HS '  for (let w = 1; w < n; w++) {
    if (idom[w] !== semi[w]) idom[w] = idom[idom[w] as number] as number;
  }' ''
run "dominator step taken from u only" $HS 'idom[v] = (semi[u] as number) < (semi[v] as number) ? u : p;' 'idom[v] = u;'
run "semidominator takes the larger" $HS 'if ((semi[u] as number) < (semi[w] as number)) semi[w] = semi[u] as number;' 'if ((semi[u] as number) > (semi[w] as number)) semi[w] = semi[u] as number;'
run "bucket not emptied" $HS '    bucket[p] = [];' ''
run "predecessors skipped" $HS 'preds[num[g.to[e] as number] as number]?.push(i);' 'void i;'
run "predecessor recorded as the root" $HS 'preds[num[g.to[e] as number] as number]?.push(i);' 'preds[num[g.to[e] as number] as number]?.push(0);'
run "tree parent recorded as the root" $HS '      parent.push(i);' '      parent.push(0);'
run "node 1 skipped in the main loop" $HS 'for (let w = n - 1; w >= 1; w--) {' 'for (let w = n - 1; w >= 2; w--) {'
run "evaluate returns the vertex itself" $HS '    return label[v] as number;' '    return v;'
run "path labels not updated" $HS '        label[y] = label[a] as number;' ''
run "path links not compressed" $HS '      link[y] = link[a] as number;' ''
run "path compressed from the bottom up" $HS 'for (const y of path.reverse())' 'for (const y of path)'
run "evaluate without the shortcut for a root" $HS '    if (link[v] === -1) return v;' ''
LIMIT=40 run "depth-first search never advances (a hang)" $HS '    cursor[i] = at + 1;' ''
LIMIT=40 run "empty snapshot not guarded (a hang)" $HS '  if (g.count === 0) return [];' ''
run "root not marked as seen" $HS '  num[0] = 0;' ''

echo "-- heap-summary.mts: rows"
run "nested objects counted twice" $HS 'if (open[l] === 0) kept[l]! += retained[i] as number;' 'kept[l]! += retained[i] as number;'
run "nesting depth never raised" $HS '      open[l]!++;' ''
run "nesting depth never lowered" $HS '    if (i < 0) { open[labelOf[~i] as number]!--; continue; }' '    if (i < 0) continue;'
run "nesting exit marker not pushed" $HS '      stack.push(~i);' ''
run "children not pushed" $HS 'for (let c = children[i] as number; c !== -1; c = sibling[c] as number) stack.push(c);' ''
run "root counted as a row" $HS 'for (let i = vertex.length - 1; i >= 1; i--) {
    sibling[i]' 'for (let i = vertex.length - 1; i >= 0; i--) {
    sibling[i]'
run "root's own retained size added" $HS '    if (i > 0) {
      const l = labelOf[i] as number;' '    {
      const l = labelOf[i] as number;'
run "rows with no object kept" $HS '    .filter((row) => row.count > 0)
' ''
run "rows sorted by ascending size" $HS 'b.retained - a.retained ||' 'a.retained - b.retained ||'
run "rows sorted by name" $HS 'b.retained - a.retained || (a.name < b.name ? -1 : 1)' '(a.name < b.name ? -1 : 1)'
run "rows sorted by shallow size" $HS 'b.retained - a.retained ||' 'b.shallow - a.shallow ||'
run "no name tie-break in the rows" $HS 'b.retained - a.retained || (a.name < b.name ? -1 : 1)' 'b.retained - a.retained'
run "ties sorted by reverse name" $HS '(a.name < b.name ? -1 : 1));' '(a.name < b.name ? 1 : -1));'
run "count of the root's group lost" $HS '    count[labelOf[i] as number]!++;' '    count[labelOf[i] as number]! += 2;'
run "shallow size not summed" $HS '    own[labelOf[i] as number]! += shallow[i] as number;' '    own[labelOf[i] as number] = shallow[i] as number;'

echo "-- heap-summary.mts: the diff"
run "diff: first step only" $HS 'counts[1] - counts[0] >= minStep && counts[2] - counts[1] >= minStep' 'counts[1] - counts[0] >= minStep'
run "diff: second step only" $HS 'counts[1] - counts[0] >= minStep && counts[2] - counts[1] >= minStep' 'counts[2] - counts[1] >= minStep'
run "diff: first against third only" $HS 'counts[1] - counts[0] >= minStep && counts[2] - counts[1] >= minStep' 'counts[2] - counts[0] >= minStep'
run "diff: either step" $HS 'counts[1] - counts[0] >= minStep && counts[2] - counts[1] >= minStep' 'counts[1] - counts[0] >= minStep || counts[2] - counts[1] >= minStep'
run "diff: equal counts count as growth" $HS 'counts[1] - counts[0] >= minStep && counts[2] - counts[1] >= minStep' 'counts[1] - counts[0] >= 0 && counts[2] - counts[1] >= 0'
run "diff: a step of exactly minStep not enough" $HS 'counts[1] - counts[0] >= minStep && counts[2] - counts[1] >= minStep' 'counts[1] - counts[0] > minStep && counts[2] - counts[1] > minStep'
run "diff: minimum ignored" $HS 'counts[1] - counts[0] >= minStep && counts[2] - counts[1] >= minStep' 'counts[1] > counts[0] && counts[2] > counts[1]'
run "diff: minimum default 0" $HS '  minStep = 1,' '  minStep = 0,'
run "diff: minimum default 2" $HS '  minStep = 1,' '  minStep = 2,'
run "diff: a name missing from the first list counted as 1" $HS 'a?.get(name) ?? 0' 'a?.get(name) ?? 1'
run "diff: a name missing from the second list counted as 1" $HS 'b?.get(name) ?? 0' 'b?.get(name) ?? 1'
run "diff: names taken from the second list" $HS 'for (const [name, last] of c as Map<string, number>)' 'for (const [name] of b as Map<string, number>)'
run "diff: sorted by the last count" $HS 'y.counts[2] - y.counts[0] - (x.counts[2] - x.counts[0]) ||' 'y.counts[2] - x.counts[2] ||'
run "diff: sorted by name only" $HS 'y.counts[2] - y.counts[0] - (x.counts[2] - x.counts[0]) ||
    (x.name < y.name ? -1 : 1)' '(x.name < y.name ? -1 : 1)'
run "diff: ties in reverse name order" $HS '(x.name < y.name ? -1 : 1));' '(x.name < y.name ? 1 : -1));'
run "diff: smallest growth first" $HS 'y.counts[2] - y.counts[0] - (x.counts[2] - x.counts[0]) ||' '(y.counts[2] - y.counts[0] - (x.counts[2] - x.counts[0])) * -1 ||'

echo "-- cpu-summary.mts"
run "cpu: the gap before the sample, not after" $CS 'profile.timeDeltas[i + 1] ?? 0' 'profile.timeDeltas[i] ?? 0'
run "cpu: the gap two samples on" $CS 'profile.timeDeltas[i + 1] ?? 0' 'profile.timeDeltas[i + 2] ?? 0'
run "cpu: self time taken from hitCount" $CS 'self.set(id, (self.get(id) ?? 0) + (profile.timeDeltas[i + 1] ?? 0));' 'self.set(id, (self.get(id) ?? 0) + (byId.get(id)?.hitCount ?? 0));'
run "cpu: one unit for each sample" $CS 'self.set(id, (self.get(id) ?? 0) + (profile.timeDeltas[i + 1] ?? 0));' 'self.set(id, (self.get(id) ?? 0) + 1);'
run "cpu: the last sample gets the first gap" $CS 'profile.timeDeltas[i + 1] ?? 0' 'profile.timeDeltas[(i + 1) % profile.timeDeltas.length] ?? 0'
run "cpu: total without the children" $CS '    if (up !== undefined) total.set(up, (total.get(up) ?? 0) + (total.get(node.id) ?? 0));' ''
run "cpu: total summed from the top down" $CS 'for (const node of [...order].reverse())' 'for (const node of order)'
run "cpu: total only one level up" $CS 'total.set(up, (total.get(up) ?? 0) + (total.get(node.id) ?? 0));' 'total.set(up, (total.get(up) ?? 0) + (self.get(node.id) ?? 0));'
run "cpu: a recursive call counted twice in total" $CS '      if (nameOf(byId.get(up) as CpuNode) === row.name) nested = true;' ''
run "cpu: every call counted as nested" $CS '    if (!nested) row.total += total.get(node.id) ?? 0;' '    if (false) row.total += total.get(node.id) ?? 0;'
run "cpu: self not summed over nodes of one name" $CS '    row.self += self.get(node.id) ?? 0;' '    row.self = self.get(node.id) ?? 0;'
run "cpu: total not summed over nodes of one name" $CS '    if (!nested) row.total += total.get(node.id) ?? 0;' '    if (!nested) row.total = total.get(node.id) ?? 0;'
run "cpu: rows sorted by total" $CS 'b.self - a.self ||' 'b.total - a.total ||'
run "cpu: rows sorted by ascending self" $CS 'b.self - a.self ||' 'a.self - b.self ||'
run "cpu: ties in reverse name order" $CS '(a.name < b.name ? -1 : 1));
}' '(a.name < b.name ? 1 : -1));
}'
run "cpu: no name shown as an empty name" $CS 'node.callFrame.functionName || "(anonymous)"' 'node.callFrame.functionName'
run "cpu: the first node is not the root" $CS 'profile.nodes.slice(0, 1)' 'profile.nodes.slice(1, 2)'
run "cpu: a child missing from the list crashes" $CS '      if (found !== undefined) {' '      {'
run "cpu parse: lengths not compared" $CS ' && samples.length === timeDeltas.length' ''
run "cpu parse: nodes not checked" $CS 'Array.isArray(nodes) && nodes.every(isNode) &&' 'Array.isArray(nodes) &&'
run "cpu parse: deltas not checked" $CS 'isNums(samples) &&
        isNums(timeDeltas)' 'isNums(samples)'
run "cpu parse: id not checked" $CS 'typeof v.id === "number" &&' ''
run "cpu parse: no id needed" $CS '"id" in v && ' ''
run "cpu parse: callFrame of any type" $CS 'typeof v.callFrame === "object" && ' ''
run "cpu parse: callFrame may be null" $CS 'v.callFrame !== null &&' ''
run "cpu parse: functionName not needed" $CS '"functionName" in v.callFrame && ' ''
run "cpu parse: functionName of any type" $CS 'typeof v.callFrame.functionName === "string"' 'true'
run "cpu parse: no error for a wrong file" $CS '  throw new TypeError("not a .cpuprofile: nodes, samples and timeDeltas are needed");' '  return { nodes: [], samples: [], timeDeltas: [] };'
run "folded: separator /" $CS '.join(";");' '.join("/");'
run "folded: a tab before the weight" $CS '`${stack} ${weight}`' '`${stack}\t${weight}`'
run "folded: (root) kept" $CS '    const stack = path.filter((name) => name !== "(root)").join(";");' '    const stack = path.join(";");'
run "folded: zero-time stacks listed" $CS '    if (weight === 0) continue;' ''
run "folded: a stack of the root alone listed" $CS '    if (stack === "") continue;' ''
run "folded: equal stacks not summed" $CS 'lines.set(stack, (lines.get(stack) ?? 0) + weight);' 'lines.set(stack, weight);'
run "folded: stacks not sorted" $CS 'return [...lines].sort(([a], [b]) => (a < b ? -1 : 1))' 'return [...lines]'
run "folded: stacks sorted backwards" $CS '(a < b ? -1 : 1))
    .map' '(a < b ? 1 : -1))
    .map'
run "folded: caller first changed to callee first" $CS 'path.unshift(nameOf(byId.get(at) as CpuNode));' 'path.push(nameOf(byId.get(at) as CpuNode));'
run "folded: weight is the total" $CS 'const weight = self.get(node.id) ?? 0;' 'const weight = (self.get(node.id) ?? 0) + 1;'

echo "-- diag-summary.mts"
run "cli: usage exits 1" $CLI '  process.exit(2);' '  process.exit(1);'
run "cli: usage on stdout" $CLI '  process.stderr.write(`${USAGE}\n`);' '  process.stdout.write(`${USAGE}\n`);'
run "cli: usage without a newline" $CLI '`${USAGE}\n`' 'USAGE'
run "cli: top may be 0" $CLI 'const number = /^[1-9]\d*$/;' 'const number = /^\d+$/;'
run "cli: top may be text" $CLI 'const number = /^[1-9]\d*$/;' 'const number = /^.*$/;'
run "cli: top default 3" $CLI 'top: { type: "string", default: "10" },' 'top: { type: "string", default: "3" },'
run "cli: min default 2" $CLI 'min: { type: "string", default: "1" },' 'min: { type: "string", default: "2" },'
run "cli: min not validated" $CLI 'if (!number.test(topText) || !number.test(minText)) usage();' 'if (!number.test(topText)) usage();'
run "cli: top not validated" $CLI 'if (!number.test(topText) || !number.test(minText)) usage();' 'if (!number.test(minText)) usage();'
run "cli: any number of files" $CLI 'if (files.length !== (command === "diff" ? 3 : 1)) usage();' ''
run "cli: diff needs two files" $CLI 'command === "diff" ? 3 : 1' 'command === "diff" ? 2 : 1'
run "cli: other commands need two files" $CLI 'command === "diff" ? 3 : 1' 'command === "diff" ? 3 : 2'
run "cli: unknown option not refused" $CLI '    return usage(); // an unknown option' '    return { command: undefined, files: [], top: "10", min: "1" };'
run "cli: unknown command not refused" $CLI '  } else usage();' '  } else print(["?"]);'
run "cli: heap table not cut to top" $CLI 'summariseSnapshot(readSnapshot(file)).slice(0, top)' 'summariseSnapshot(readSnapshot(file))'
run "cli: diff table not cut to top" $CLI 'grown.slice(0, top)' 'grown'
run "cli: cpu table not cut to top" $CLI 'summariseProfile(readProfile(file)).slice(0, top)' 'summariseProfile(readProfile(file))'
run "cli: diff reads the files in reverse" $CLI 'const lists = files.map((f) => summariseSnapshot(readSnapshot(f)));' 'const lists = files.map((f) => summariseSnapshot(readSnapshot(f))).reverse();'
run "cli: diff ignores --min" $CLI '      Number(minText));' '      1);'
run "cli: diff without the nothing-grew line" $CLI '    if (grown.length === 0) print(["(nothing grew in both steps)"]);' ''
run "cli: folded cut to top" $CLI 'print(foldedStacks(readProfile(file)).map(show));' 'print(foldedStacks(readProfile(file)).map(show).slice(0, top));'
run "cli: read error exits 2" $CLI '  process.exit(1);
}' '  process.exit(2);
}'
run "cli: read error with a stack trace" $CLI '  process.stderr.write(`diag-summary: ${reason}\n`);' '  process.stderr.write(`diag-summary: ${reason}\n${String((error as Error).stack)}\n`);'
run "cli: read error not caught" $CLI '} catch (error) {' '} catch (error) { throw error;'
run "cli: cpu column width 8" $CLI 'cell("self us", 10)' 'cell("self us", 8)'
run "cli: diff column width 6" $CLI 'cell("first", 8)' 'cell("first", 6)'
run "cli: diff header text" $CLI 'label("grew in both steps")' 'label("grew")'
run "fixture: the handler always returns req-0" $LH '    return stamp;' '    return "req-0";'
run "cli: heap shows the count column last" $CLI 'label(r.name) + cell(r.count, 8) + cell(r.shallow, 10) +
        cell(r.retained, 10)' 'label(r.name) + cell(r.shallow, 10) + cell(r.count, 8) +
        cell(r.retained, 10)'
run "cli: column width 6 for counts" $CLI 'label(r.name) + cell(r.count, 8) + cell(r.shallow, 10) +' 'label(r.name) + cell(r.count, 6) + cell(r.shallow, 10) +'
run "cli: names cut at 10 characters" $CLI 'show(name).slice(0, 40).padEnd(40)' 'show(name).slice(0, 10).padEnd(40)'
run "cli: names not cut" $CLI 'show(name).slice(0, 40).padEnd(40)' 'show(name).padEnd(40)'
run "cli: names not escaped" $CLI 'show(name).slice(0, 40).padEnd(40)' 'name.slice(0, 40).padEnd(40)'
run "cli: names cut before they are escaped" $CLI 'show(name).slice(0, 40).padEnd(40)' 'show(name.slice(0, 40)).padEnd(40)'
run "cli: folded lines not escaped" $CLI 'print(foldedStacks(readProfile(file)).map(show));' 'print(foldedStacks(readProfile(file)));'
run "cli: only characters below 0x20 escaped" $CLI '/[\p{Cc}\p{Cf}\u2028\u2029]/gu' '/[\u0000-\u001f]/gu'
run "cli: format characters not escaped" $CLI '/[\p{Cc}\p{Cf}\u2028\u2029]/gu' '/[\p{Cc}\u2028\u2029]/gu'
run "cli: line separators not escaped" $CLI '/[\p{Cc}\p{Cf}\u2028\u2029]/gu' '/[\p{Cc}\p{Cf}]/gu'
run "cli: escape written as a bare code" $CLI '`\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`' '`${c.charCodeAt(0)}`'
run "cli: table without a header (heap)" $CLI '    print([`${label("constructor")}${cell("count", 8)}${cell("shallow", 10)}` +
      cell("retained", 10),' '    print(['
run "cli: header names the wrong column" $CLI 'cell("retained", 10),' 'cell("size", 10),'
run "cli: cpu in milliseconds" $CLI 'cell(r.self, 10) + cell(r.total, 10))]);' 'cell(r.self / 1000, 10) + cell(r.total / 1000, 10))]);'
echo "-- leaky-handlers.mts: each fix reverted, and a fix that does not work"
run "cache fix reverted" $LH '        if (fixed && cache.size > BOUND) cache.delete(cache.keys().next().value ?? -1);' ''
run "cache bound 1,000" $LH 'cache.size > BOUND' 'cache.size > 1_000'
run "cache bound 5" $LH 'export const BOUND = 10;' 'export const BOUND = 5;'
run "cache bound 1,000 (shared constant)" $LH 'export const BOUND = 10;' 'export const BOUND = 1_000;'
run "cache evicts the newest" $LH 'cache.delete(cache.keys().next().value ?? -1);' 'cache.delete(i);'
run "cache fix applied to the leaky variant too" $LH 'if (fixed && cache.size > BOUND)' 'if (cache.size > BOUND)'
run "emitter fix reverted" $LH '        if (fixed) bus.off("tick", onTick);' ''
run "emitter fix removes a different function" $LH 'if (fixed) bus.off("tick", onTick);' 'if (fixed) bus.off("tick", () => {});'
run "emitter fix removes a different event" $LH 'if (fixed) bus.off("tick", onTick);' 'if (fixed) bus.off("tock", onTick);'
run "emitter listener never added" $LH '        bus.on("tick", onTick);' ''
run "timer fix reverted" $LH '        if (fixed) clearInterval(timer);
        else timers.add(timer);' '        timers.add(timer);'
run "timer cleared with clearTimeout" $LH 'if (fixed) clearInterval(timer);' 'if (fixed) clearTimeout(timer);'
run "timer fix clears nothing" $LH 'if (fixed) clearInterval(timer);' 'if (fixed) timers.delete(timer);'
run "timer unref'd, not cleared (still leaks)" $LH 'if (fixed) clearInterval(timer);
        else timers.add(timer);' 'timer.unref();
        timers.add(timer);'
run "timer leaky variant clears too" $LH 'if (fixed) clearInterval(timer);
        else timers.add(timer);' 'clearInterval(timer);'
run "abort fix reverted" $LH '            if (fixed) stop.signal.removeEventListener("abort", onAbort);' ''
run "abort fix removes a different function" $LH 'stop.signal.removeEventListener("abort", onAbort);' 'stop.signal.removeEventListener("abort", () => {});'
run "abort fix removes a different event" $LH 'stop.signal.removeEventListener("abort", onAbort);' 'stop.signal.removeEventListener("close", onAbort);'
run "abort listener never added" $LH '        stop.signal.addEventListener("abort", onAbort);' ''
run "context fix reverted" $LH '          if (fixed) bus.off("tick", bound);' ''
run "context fix removes a different function" $LH 'if (fixed) bus.off("tick", bound);' 'if (fixed) bus.off("tick", () => {});'
run "context callback not bound (no store held)" $LH 'AsyncLocalStorage.bind((): void => {})' '((): void => {})'
run "context store not run (no store held)" $LH '        store.run({ record: make() }, () => {' '        ((fn: () => void) => fn())(() => {'
run "array fix reverted" $LH '        if (fixed) recent[i % BOUND] = make();
        else recent.push(make());' '        recent.push(make());'
run "array ring twice as large" $LH 'recent[i % BOUND] = make()' 'recent[i % (BOUND * 2)] = make()'
run "array ring never wraps" $LH 'recent[i % BOUND] = make()' 'recent[i] = make()'
run "array fix applied to the leaky variant too" $LH 'if (fixed) recent[i % BOUND] = make();' 'if (true) recent[i % BOUND] = make();'
run "context of the request not used" $LH 'new QuoteRecord(i, requestId);' 'new QuoteRecord(i, "none");'
run "handler outside the request context" $LH '  return withContext({ requestId: `req-${i}`, tenantId: "acme" }, () => {' '  return ((fn: () => string) => fn())(() => {'
run "records without the fake token" $LH 'this.note = `tok_fake1_quote${id}`;' 'this.note = `quote${id}`;'
run "record class renamed" $LH 'export class QuoteRecord {' 'export class Quote {'
run "record without its lines" $LH 'readonly lines: readonly number[] = Array.from({ length: 64 }, (_, i) => i);' 'readonly lines: readonly number[] = [];'
run "listener count of the wrong event" $LH 'return getEventListeners(bus, "tick").length;' 'return getEventListeners(bus, "tock").length;'
run "listener count always null" $LH 'export function listenerCount(shape: Shape): number | null {' 'export function listenerCount(shape: Shape): number | null {
  if (shape) return null;'
run "listener count of the abort signal wrong" $LH 'getEventListeners(stop.signal, "abort").length' 'getEventListeners(stop.signal, "close").length'
run "listener limit warning left on" $LH 'setMaxListeners(0, bus);' ''

echo "-- leaky-handlers.mts: reset()"
run "reset leaves the cache" $LH '  cache.clear();' ''
run "reset leaves the recent list" $LH '  recent.length = 0;' ''
run "reset leaves the listeners" $LH '  bus.removeAllListeners();' ''
run "reset keeps the old signal" $LH '  stop = new AbortController();' ''
run "reset leaves the timer set" $LH '  timers.clear();' ''
LIMIT=40 run "reset leaves the timers running (a hang)" $LH '  for (const timer of timers) clearInterval(timer); // or the process would not end' ''
LIMIT=40 run "timer fix reverted, cleanup kept (the test fails, no hang)" $LH '        if (fixed) clearInterval(timer);
        else timers.add(timer);' '        timers.add(timer);'
LIMIT=40 run "timer fix reverted, test cleanup removed (a hang)" $LH '        if (fixed) clearInterval(timer);
        else timers.add(timer);' '        timers.add(timer);' \
  $TL '      reset();
    });' '    });'
run "test cleanup removed, nothing failing (no difference)" $TL '      reset();
    });' '    });'
run "test's own reset() removed" $TL '    reset();
    assert.equal(live(), 0);' '    assert.equal(live(), 0);'
run "test does not wait a turn" $TL '    await tick(); // a promise'"'"'s finally() runs in a later turn' ''
run "test counts records by heapUsed" $TL 'const live = (): number => queryObjects(QuoteRecord, { format: "count" });' 'const live = (): number => Math.round(process.memoryUsage().heapUsed / 1_000_000) * 0 + 200;'
run "test: 20 requests" $TL 'const REQUESTS = 200;' 'const REQUESTS = 20;'
run "test: 5 requests (fewer than the bound)" $TL 'const REQUESTS = 200;' 'const REQUESTS = 5;'
run "test: the warning listener never removed" $TL '      process.off("warning", onWarning);
' ''

echo "-- hangs: what t.after(), unref() and a spawn timeout are for"
run "spawn timeout removed, cli ends at once (no difference)" $TI '    timeout: 20_000,' ''
run "cli stays alive after the usage line, spawn timeout kept" $CLI '  process.exit(2);' '  setInterval(() => {}, 1000);'
LIMIT=40 run "cli stays alive after the usage line, no spawn timeout" $CLI '  process.exit(2);' '  setInterval(() => {}, 1000);' \
  $TI '    timeout: 20_000,' ''
run "real-snapshot folder not removed by its test" $TH '  t.after(() => rmSync(dir, { recursive: true, force: true }));' ''
run "cli folder not removed by its test" $TI \
  '"diag-summary-test-"));
    t.after(() => rm(dir, { recursive: true, force: true }));' '"diag-summary-test-"));'
run "cli names test: folder not removed" $TI \
  '"diag-summary-names-"));
    t.after(() => rm(dir, { recursive: true, force: true }));' '"diag-summary-names-"));'
run "real snapshot: 299 records" $TH 'Array.from({ length: 300 }' 'Array.from({ length: 299 }'
run "real snapshot: records not kept alive" $TH '  const records = Array.from({ length: 300 }, (_, i) => new QuoteRecord(i, `req-${i}`));' '  const records = Array.from({ length: 300 }, (_, i) => new QuoteRecord(i, `req-${i}`)); records.length = 0;'

echo "-- leaky-server.mts (demo only: the tests do not start it; the demo does)"
DEMO=demo run "server: variant ignored" $LS 'process.env["LEAK_VARIANT"] === "fixed" ? "fixed" : "leaky"' '"leaky"'
DEMO=demo run "server: always the fixed variant" $LS 'process.env["LEAK_VARIANT"] === "fixed" ? "fixed" : "leaky"' '"fixed"'
DEMO=demo run "server: request index not advanced" $LS 'handle(shape, variant, served++);' 'handle(shape, variant, served);'
DEMO=demo run "server: handler not called" $LS '  handle(shape, variant, served++);' ''
DEMO=demo run "server: a free port, not LEAK_PORT" $LS 'Number(process.env["LEAK_PORT"] ?? 0)' '0'
DEMO=demo run "server: wrong shape served" $LS '  handle(shape, variant, served++);' '  handle("array", variant, served++);'
DEMO=demo run "server: unknown route answers 204" $LS '    res.writeHead(404).end();' '    res.writeHead(204).end();'
DEMO=demo run "server: POST served as GET" $LS 'req.method !== "GET" || ' ''
DEMO=demo run "server: token passed is wrong" $LS '      token,' '      token: "x".repeat(20),'
DEMO=demo run "server: snapshot folder not passed" $LS '        dir,' '        dir: "snapshots",'
DEMO=demo run "server: snapshot interval not passed" $LS 'minIntervalMs: diag.SNAPSHOT_MIN_INTERVAL_MS,' 'minIntervalMs: 0,'
DEMO=demo run "server: snapshot file limit 1" $LS 'maxFiles: diag.SNAPSHOT_MAX_FILES,' 'maxFiles: 1,'
DEMO=demo run "server: snapshot heap limit in bytes" $LS 'maxHeapBytes: diag.SNAPSHOT_MAX_HEAP_MB * 1_048_576,' 'maxHeapBytes: diag.SNAPSHOT_MAX_HEAP_MB,'
DEMO=demo run "server: diagnostics port ignored" $LS '    diag.DIAG_PORT,' '    0,'
DEMO=demo run "server: endpoint started although not enabled" $LS 'if (diag.DIAG_ENABLED && token !== undefined && dir !== undefined) {' 'if (token !== undefined && dir !== undefined) {'
DEMO=demo run "server: endpoint never started" $LS 'if (diag.DIAG_ENABLED && token !== undefined && dir !== undefined) {' 'if (false) {'
DEMO=demo run "server: endpoint logs nothing" $LS '      logger: log,' ''
DEMO=demo run "server: no start-up line for the app" $LS 'log.info("leaky app listening", { port: appPort, variant });' ''
DEMO=demo run "server: the token logged" $LS 'log.info("diagnostics listening", { port });' 'log.info("diagnostics listening", { port, token: diag.DIAG_TOKEN });'
DEMO=demo run "server: the token logged under a plain key" $LS 'log.info("diagnostics listening", { port });' 'log.info("diagnostics listening", { port, note: diag.DIAG_TOKEN });'
DEMO=demo run "server: loop probe replaced by a constant" $LS 'loop: startLoopProbe(),' 'loop: { report: () => ({ windowMs: 0, utilization: 0, samples: 0, delayMeanMs: 0, delayP99Ms: 0, delayMaxMs: 0 }) },'
DEMO=demo run "server: sampler of capacity 0" $LS 'capacity: 120' 'capacity: 0'
DEMO=demo run "server: sampler interval 5 ms" $LS 'intervalMs: 5_000' 'intervalMs: 5'
DEMO=demo run "server: bad configuration exits 0" $LS '  process.exit(2);' '  process.exit(0);'
DEMO=demo run "server: any error treated as a configuration error" $LS '  if (!(error instanceof ConfigError)) throw error;' ''

restore
echo "mutants: $total, killed by the tests: $((total - survived)), survived the tests: $survived"
echo "of the survivors, caught only by the demo: $demo_caught"
echo "runs that left a process behind (killed by pid): $leaks"
for n in "${names[@]}"; do
  echo "  survivor: ${n}"
  reason "${n}" | fold -s -w 80 | sed 's/^/      /'
done
ok=yes
for f in $FILES; do cmp -s $BK/$f $A/$f || ok=no; done
echo "after restore: the nine files of the scratch copy equal their originals: $ok"
echo "lab files in the repository unchanged: $([ "$LAB0" = "$(lab_hash)" ] && echo yes || echo NO)"
echo "git status and diff of acme-orders unchanged: \
$([ "$TREE0" = "$(tree_hash)" ] && echo yes || echo NO)"
echo "processes left now: $(leftover)"
echo "snapshot files in the scratch copy (removed on exit; demo mutants make them): $(find $S -name '*.heapsnapshot' | wc -l)"
