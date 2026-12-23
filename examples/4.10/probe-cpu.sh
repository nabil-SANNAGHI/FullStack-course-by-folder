#!/usr/bin/env bash
# file: examples/4.10/probe-cpu.sh
# Runs the 4.10.4 examples twice. The captures and docs lines are diffed; the reader's
# table (hits and times) is a sample, saved in cpu-reader-samples*.txt, not diffed.
# The profiles go to a temp folder that is removed. Needs network access for the docs.
# Run from the repository root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.10
dir=$(mktemp -d)
for page in cli v8 inspector; do
  timeout 60 curl -sS -m 50 -o "$dir/$page.json" \
    "https://nodejs.org/docs/latest-v26.x/api/$page.json" || exit 1
done
for r in "" "-run1"; do
  prof="$dir/prof$r"
  mkdir "$prof"
  {
    echo "\$ env -u NODE_OPTIONS node examples/4.10/cpu-capture.mts v8"
    env -u NODE_OPTIONS timeout 60 node $out/cpu-capture.mts v8 2>&1
    echo "\$ env -u NODE_OPTIONS node examples/4.10/cpu-capture.mts session"
    env -u NODE_OPTIONS timeout 60 node $out/cpu-capture.mts session 2>&1
    echo "\$ env -u NODE_OPTIONS node --cpu-prof --cpu-prof-dir=<dir> \\"
    echo "    examples/4.10/cpu-work.mts"
    env -u NODE_OPTIONS timeout 60 node --cpu-prof --cpu-prof-dir="$prof" \
      $out/cpu-work.mts 2>&1
    echo "\$ ls <dir>   (digits shown as N)"
    ls "$prof" | sed -E 's/[0-9]+/N/g'
    echo "\$ node examples/4.10/cpu-self-total.mts --handmade"
    node $out/cpu-self-total.mts --handmade 2>&1
  } > $out/cpu-capture-output$r.txt
  file=$(ls "$prof"/*.cpuprofile)
  { echo "\$ node examples/4.10/cpu-self-total.mts <dir>/<profile> 8"
    node $out/cpu-self-total.mts "$file" 8 2>&1
  } > $out/cpu-reader-samples$r.txt
  { echo "\$ node examples/4.10/cpu-self-total.mts <dir>/<profile> 6 total"
    node $out/cpu-self-total.mts "$file" 6 total 2>&1
  } > $out/cpu-by-total-samples$r.txt
done
echo '$ bash examples/4.10/probe-cpu.sh (docs sentences)' > $out/cpu-docs-output.txt
DIR="$dir" timeout 60 node -e '
const fs = require("node:fs");
const clean = (s) => s.replace(/<[^>]+>/g, "").replace(/&#x27;/g, "\x27")
  .replace(/&#x3C;/g, "<").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
  .replace(/&#x60;/g, "`").replace(/\s+/g, " ").trim();
const find = (page, label) => {
  const file = process.env.DIR + "/" + page + ".json";
  const json = JSON.parse(fs.readFileSync(file, "utf8"));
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
const say = (page, label, re) => {
  const text = clean(find(page, label).desc ?? "");
  const m = re.exec(text);
  if (m === null) throw new Error("no text " + re + " in " + label);
  console.log(wrap(page + " | " + m[0]));
};
say("cli", "`--cpu-prof`", /Starts the V8 CPU profiler[^.]*\./);
say("cli", "`--cpu-prof-interval`", /The default is \d+ microseconds\./);
const added = (page, label) => JSON.stringify(find(page, label).meta.added);
console.log("cli | --cpu-prof-dir stable since: " +
  find("cli", "`--cpu-prof-dir`").meta.changes[0].version.join(", "));
say("v8", "`syncCpuProfileHandle.stop()`", /Stopping collecting the profile[^.]*\./);
const start = "`v8.startCpuProfile([options])`";
console.log("v8 | startCpuProfile added " + added("v8", start) +
  ", stop() returns " +
  find("v8", "`syncCpuProfileHandle.stop()`").signatures[0].return.type);
const stab = [];
const walk2 = (n) => {
  if (!n || typeof n !== "object") return;
  if (n.stability !== undefined) stab.push(n.textRaw + ": Stability " + n.stability);
  for (const k of Object.keys(n)) if (Array.isArray(n[k])) n[k].forEach(walk2);
};
walk2(JSON.parse(fs.readFileSync(process.env.DIR + "/inspector.json", "utf8")));
console.log("inspector | " + stab.slice(0, 2).join("; "));
' >> $out/cpu-docs-output.txt 2>&1
types=acme-orders/node_modules/@types/node/inspector.generated.d.ts
{ echo "\$ grep -B2 'timeDeltas?' $types"
  grep -B2 'timeDeltas?' $types | \
    sed 's/^ *//' | head -1 | fmt -w 80
} >> $out/cpu-docs-output.txt
cp $out/cpu-docs-output.txt $out/cpu-docs-output-run1.txt
rm -rf "$dir"
leftovers=$out/cpu-leftovers-output.txt
echo "\$ pgrep -f '^[^ ]*node .*examples/4.10/'; ls <temp folder>" > $leftovers
{ pgrep -f '^[^ ]*node .*examples/4.10/' || echo "no process left"
  ls "$dir" 2>/dev/null || echo "removed"; } >> $leftovers
cp $leftovers $out/cpu-leftovers-output-run1.txt
