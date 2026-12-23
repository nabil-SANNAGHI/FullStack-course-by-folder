#!/usr/bin/env bash
# file: examples/4.10/probe-reading.sh
# Runs the 4.10.7 examples twice. The graph and three-snapshot checks are diffed; the
# sizes, the file bytes and the timing are samples (snapshot-three-samples*.txt, not
# diffed). Quotes the docs sentences from the v26.x v8 JSON page and from the Node.js
# guide on heap snapshots. Snapshots are written only into a temp folder that the
# example removes; the probe then looks for leftover processes and .heapsnapshot files.
# Needs network access for the docs. Run from the repository root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.10
dir=$(mktemp -d)
timeout 60 curl -sS -m 50 -o "$dir/v8.json" \
  "https://nodejs.org/docs/latest-v26.x/api/v8.json" || exit 1
timeout 60 curl -sSL -m 50 -o "$dir/guide.html" \
  "https://nodejs.org/learn/diagnostics/memory/using-heap-snapshot" || exit 1
run() { env -u NODE_OPTIONS timeout 120 node "$@" 2>&1; }
for r in "" "-run1"; do
  { echo "\$ node examples/4.10/snapshot-graph.mts"
    run $out/snapshot-graph.mts
  } > $out/snapshot-graph-output$r.txt
  { echo "\$ env -u NODE_OPTIONS node examples/4.10/snapshot-three.mts"
    run $out/snapshot-three.mts
  } > $out/snapshot-three-output$r.txt
  { echo "\$ env -u NODE_OPTIONS node examples/4.10/snapshot-three.mts --samples"
    run $out/snapshot-three.mts --samples
  } > $out/snapshot-three-samples$r.txt
done
echo '$ bash examples/4.10/probe-reading.sh (docs sentences)' > $out/reading-docs-output.txt
DIR="$dir" timeout 60 node -e '
const fs = require("node:fs");
const clean = (s) => s.replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "\x27")
  .replace(/&#x3C;/g, "<").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
  .replace(/&#x60;/g, "`").replace(/\s+/g, " ").trim();
const wrap = (line) => {
  const out = [];
  let cur = "";
  for (const word of line.split(" ")) {
    if ((cur + " " + word).length > 86) { out.push(cur); cur = "    " + word; }
    else cur = cur === "" ? word : cur + " " + word;
  }
  return [...out, cur].join("\n");
};
const json = JSON.parse(fs.readFileSync(process.env.DIR + "/v8.json", "utf8"));
let hit = null;
const walk = (n) => {
  if (!n || typeof n !== "object") return;
  if ((n.textRaw ?? "") === "`v8.writeHeapSnapshot([filename[,options]])`") hit = hit ?? n;
  for (const k of Object.keys(n)) if (Array.isArray(n[k])) n[k].forEach(walk);
};
walk(json);
if (hit === null) throw new Error("no writeHeapSnapshot entry");
const d = clean(hit.desc ?? "");
const m = /The JSON schema is undocumented[^.]*\./.exec(d);
if (m === null) throw new Error("no schema sentence");
console.log(wrap("v8 writeHeapSnapshot | " + m[0]));
const g = clean(fs.readFileSync(process.env.DIR + "/guide.html", "utf8"));
const say = (re) => {
  const f = re.exec(g);
  if (f === null) throw new Error("no guide text " + re);
  console.log(wrap("Node.js guide | " + f[0]));
};
say(/You can find a memory leak by comparing two snapshots\./);
say(/Let the process load all sources and finish bootstrapping\./);
say(/Take one heap snapshot\./);
say(/Take another heap snapshot\./);
' >> $out/reading-docs-output.txt 2>&1
cp $out/reading-docs-output.txt $out/reading-docs-output-run1.txt
rm -rf "$dir"
leftovers=$out/reading-leftovers-output.txt
echo "\$ pgrep -f '^[^ ]*node .*examples/4.10/'; find . -name '*.heapsnapshot'; ls <temp folder>" > $leftovers
{ pgrep -f '^[^ ]*node .*examples/4.10/' || echo "no process left"
  find . -name node_modules -prune -o -name '*.heapsnapshot' -print | grep . || \
    echo "no .heapsnapshot file in the repository"
  ls "$dir" 2>/dev/null || echo "removed"; } >> $leftovers
cp $leftovers $out/reading-leftovers-output-run1.txt
