#!/usr/bin/env bash
# file: examples/4.10/probe-snapshot.sh
# Runs the 4.10.6 examples twice. The checks are diffed; sizes, times, RSS and the child
# heap are samples (snapshot-*-samples*.txt, not diffed). Quotes the docs sentences from
# the v26.x JSON pages. Every example writes only into its own temp folder and removes
# it; the probe then looks for leftover processes and .heapsnapshot files. Needs network
# access for the docs. Run from the repository root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.10
dir=$(mktemp -d)
for page in cli v8; do
  timeout 60 curl -sS -m 50 -o "$dir/$page.json" \
    "https://nodejs.org/docs/latest-v26.x/api/$page.json" || exit 1
done
run() { env -u NODE_OPTIONS timeout 90 node "$@" 2>&1; }
for r in "" "-run1"; do
  { echo "\$ env -u NODE_OPTIONS node examples/4.10/snapshot-write.mts"
    run $out/snapshot-write.mts
  } > $out/snapshot-write-output$r.txt
  { echo "\$ env -u NODE_OPTIONS node examples/4.10/snapshot-write.mts --samples"
    run $out/snapshot-write.mts --samples
  } > $out/snapshot-write-samples$r.txt
  { echo "\$ env -u NODE_OPTIONS node examples/4.10/snapshot-signal.mts"
    run $out/snapshot-signal.mts
    echo "\$ env -u NODE_OPTIONS node examples/4.10/snapshot-near-limit.mts"
    run $out/snapshot-near-limit.mts
  } > $out/snapshot-signal-output$r.txt
  { echo "\$ env -u NODE_OPTIONS node examples/4.10/snapshot-signal.mts --samples"
    run $out/snapshot-signal.mts --samples
    echo "\$ env -u NODE_OPTIONS node examples/4.10/snapshot-near-limit.mts --samples"
    run $out/snapshot-near-limit.mts --samples
  } > $out/snapshot-signal-samples$r.txt
done
echo '$ bash examples/4.10/probe-snapshot.sh (docs sentences)' > $out/snapshot-docs-output.txt
DIR="$dir" timeout 60 node -e '
const fs = require("node:fs");
const clean = (s) => s.replace(/<[^>]+>/g, "").replace(/&#x27;/g, "\x27")
  .replace(/&#x3C;/g, "<").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
  .replace(/&#x60;/g, "`").replace(/\s+/g, " ").trim();
const find = (page, label) => {
  const json = JSON.parse(fs.readFileSync(process.env.DIR + "/" + page + ".json", "utf8"));
  let hit = null;
  const walk = (n) => {
    if (!n || typeof n !== "object") return;
    if ((n.textRaw ?? "") === label) hit = hit ?? n;
    for (const k of Object.keys(n)) if (Array.isArray(n[k])) n[k].forEach(walk);
  };
  walk(json);
  if (hit === null) throw new Error("no entry " + label);
  return hit;
};
const wrap = (line) => {
  const out = [];
  let cur = "";
  for (const word of line.split(" ")) {
    if ((cur + " " + word).length > 86) { out.push(cur); cur = "    " + word; }
    else cur = cur === "" ? word : cur + " " + word;
  }
  return [...out, cur].join("\n");
};
const say = (page, label, re, name) => {
  const m = re.exec(clean(find(page, label).desc ?? ""));
  if (m === null) throw new Error("no text " + re + " in " + label);
  console.log(wrap(name + " | " + m[0]));
};
const w = "`v8.writeHeapSnapshot([filename[,options]])`";
const g = "`v8.getHeapSnapshot([options])`";
say("v8", w, /The JSON schema is undocumented[^.]*\./, "writeHeapSnapshot");
say("v8", w, /A heap snapshot is specific[^.]*\./, "writeHeapSnapshot");
say("v8", w, /Creating a heap snapshot requires[^.]*\./, "writeHeapSnapshot");
say("v8", w, /Generating a snapshot is[^.]*\./, "writeHeapSnapshot");
const pat = /the pattern (`[^`]*`)/.exec(clean(find("v8", w).signatures[0].params[0].desc));
console.log(wrap("writeHeapSnapshot default name | " + pat[1]));
say("v8", g, /returns a Readable Stream[^.]*\./, "getHeapSnapshot");
say("v8", g, /Generating a snapshot is[^.]*\./, "getHeapSnapshot");
const sig = "`--heapsnapshot-signal=signal`";
say("cli", sig, /Enables a signal handler.*?received\./, "--heapsnapshot-signal");
say("cli", sig, /\$ ls Heap\S+/, "--heapsnapshot-signal example");
const near = "`--heapsnapshot-near-heap-limit=max_count`";
say("cli", near, /Writes a V8 heap snapshot[^.]*\./, "--heapsnapshot-near-heap-limit");
const ng = /It.s not guaranteed that Node\.js will write exactly max_count snapshots/;
say("cli", near, ng, "--heapsnapshot-near-heap-limit");
console.log("--heapsnapshot-near-heap-limit | no longer experimental: " +
  find("cli", near).meta.changes[0].version.join(", "));
say("cli", "`--diagnostic-dir=directory`", /Affects the default[^.]*\.?/, "--diagnostic-dir");
say("cli", "`--heap-prof`", /Starts the V8 heap profiler[^.]*\./, "--heap-prof");
say("cli", "`--heap-prof`", /is named \S+/, "--heap-prof name");
console.log("--heap-prof | stable since: " +
  find("cli", "`--heap-prof`").meta.changes[0].version.join(", "));
console.log("v8.startHeapProfile | added " +
  JSON.stringify(find("v8", "`v8.startHeapProfile([options])`").meta.added) +
  ", stability field: " +
  String(find("v8", "`v8.startHeapProfile([options])`").stability));
' >> $out/snapshot-docs-output.txt 2>&1
cp $out/snapshot-docs-output.txt $out/snapshot-docs-output-run1.txt
rm -rf "$dir"
leftovers=$out/snapshot-leftovers-output.txt
echo "\$ pgrep -f 'node .*examples/4.10/'; find . -name '*.heapsnapshot'; ls <temp folder>" > $leftovers
{ pgrep -f 'node .*examples/4.10/' || echo "no process left"
  find . -name node_modules -prune -o -name '*.heapsnapshot' -print | grep . || \
    echo "no .heapsnapshot file in the repository"
  ls "$dir" 2>/dev/null || echo "removed"; } >> $leftovers
cp $leftovers $out/snapshot-leftovers-output-run1.txt
