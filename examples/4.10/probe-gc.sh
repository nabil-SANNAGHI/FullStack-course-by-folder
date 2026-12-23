#!/usr/bin/env bash
# file: examples/4.10/probe-gc.sh
# Runs the 4.10.3 examples twice. The checks are diffed; trace lines, counts, times and
# the floor columns are samples (saved in *-samples*.txt, not diffed). Quotes the docs
# sentences from the v26.x JSON pages. Checks that no child is left and the temp folder
# is removed. Needs network access for the docs. Run from the repository root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.10
dir=$(mktemp -d)
for page in perf_hooks v8 cli; do
  timeout 60 curl -sS -m 50 -o "$dir/$page.json" \
    "https://nodejs.org/docs/latest-v26.x/api/$page.json" || exit 1
done
timeout 60 curl -sSL -m 50 -o "$dir/guide.html" \
  "https://nodejs.org/learn/diagnostics/memory/using-gc-traces" || exit 1
for r in "" "-run1"; do
  { echo "\$ env -u NODE_OPTIONS node examples/4.10/trace-gc.mts"
    env -u NODE_OPTIONS timeout 60 node $out/trace-gc.mts 2>&1
  } > $out/trace-gc-output$r.txt
  { echo "\$ env -u NODE_OPTIONS node examples/4.10/trace-gc.mts --lines"
    env -u NODE_OPTIONS timeout 60 node $out/trace-gc.mts --lines 2>&1
  } > $out/trace-gc-samples$r.txt
  { echo "\$ env -u NODE_OPTIONS node examples/4.10/gc-observer.mts"
    env -u NODE_OPTIONS timeout 60 node $out/gc-observer.mts 2>&1
  } > $out/gc-observer-output$r.txt
  { echo "\$ env -u NODE_OPTIONS node examples/4.10/gc-observer.mts --counts"
    env -u NODE_OPTIONS timeout 60 node $out/gc-observer.mts --counts 2>&1
  } > $out/gc-observer-samples$r.txt
  { echo "\$ env -u NODE_OPTIONS node --expose-gc examples/4.10/gc-floor.mts"
    env -u NODE_OPTIONS timeout 60 node --expose-gc $out/gc-floor.mts 2>&1
  } > $out/gc-floor-output$r.txt
  { echo "\$ env -u NODE_OPTIONS node --expose-gc examples/4.10/gc-floor.mts --table"
    env -u NODE_OPTIONS timeout 60 node --expose-gc $out/gc-floor.mts --table 2>&1
  } > $out/gc-floor-samples$r.txt
done
echo '$ bash examples/4.10/probe-gc.sh (docs sentences)' > $out/gc-docs-output.txt
DIR="$dir" timeout 60 node -e '
const fs = require("node:fs");
const text = (page) => {
  const parts = [];
  const walk = (node) => {
    if (!node || typeof node !== "object") return;
    if (typeof node.desc === "string") parts.push(node.desc);
    for (const key of Object.keys(node)) {
      if (Array.isArray(node[key])) node[key].forEach(walk);
    }
  };
  walk(JSON.parse(fs.readFileSync(process.env.DIR + "/" + page + ".json", "utf8")));
  return parts.join(" ").replace(/<[^>]+>/g, "").replace(/&#x27;/g, "\x27")
    .replace(/&#x3C;/g, "<").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&#x60;/g, "`").replace(/\s+/g, " ");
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
const quote = (page, pattern, label) => {
  const hit = pattern.exec(text(page));
  if (hit === null) throw new Error("no text " + pattern);
  console.log(wrap(label + " | " + hit[0]));
};
quote("perf_hooks", /When performanceEntry\.type is equal to .gc., the [^:]*:/, "perf_hooks");
quote("perf_hooks", /Because PerformanceObserver instances introduce[^.]*\./, "perf_hooks");
quote("v8", /This API collects GC data in current thread\./, "v8");
const cli = text("cli");
console.log("cli | occurrences of trace-gc in the cli page: " +
  (cli.match(/trace-gc|trace_gc/g) ?? []).length);
const guide = fs.readFileSync(process.env.DIR + "/guide.html", "utf8")
  .replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "\x27").replace(/&#x3C;/g, "<")
  .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\s+/g, " ");
const count = (word) => (guide.match(new RegExp(word, "g")) ?? []).length;
console.log(wrap("Node.js guide (Tracing garbage collection) | mentions of Mark-sweep: " +
  count("Mark-sweep") + ", of pooled: " + count("pooled") + ", of Mark-Compact: " +
  count("Mark-Compact")));
const two = /We.ll only focus on two events here: [A-Z][a-z]+ [A-Za-z-]+/.exec(guide);
if (two === null) throw new Error("no two-events sentence");
console.log(wrap("Node.js guide | " + two[0]));
' >> $out/gc-docs-output.txt 2>&1
{ echo "\$ node --v8-options | grep -A1 -e '--trace-gc ('"
  env -u NODE_OPTIONS node --v8-options | grep -A1 -e '--trace-gc ('
} >> $out/gc-docs-output.txt
cp $out/gc-docs-output.txt $out/gc-docs-output-run1.txt
rm -rf "$dir"
echo "\$ pgrep -f '^[^ ]*node .*examples/4.10/'; ls <temp folder>" > $out/gc-leftovers-output.txt
{ pgrep -f '^[^ ]*node .*examples/4.10/' || echo "no process left"
  ls "$dir" 2>/dev/null || echo "removed"; } >> $out/gc-leftovers-output.txt
cp $out/gc-leftovers-output.txt $out/gc-leftovers-output-run1.txt
