#!/usr/bin/env bash
# file: examples/4.10/probe-memory.sh
# Runs the 4.10.2 examples twice. Checks and the docs quotes are diffed; the byte
# counts, the heap limits and V8's report text are samples (saved in *-samples*.txt, not
# diffed). Checks that no child is left and that the temp folder is removed. Needs
# network access for the docs. Run from the repository root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.10
dir=$(mktemp -d)
for page in process v8 cli; do
  timeout 60 curl -sS -m 50 -o "$dir/$page.json" \
    "https://nodejs.org/docs/latest-v26.x/api/$page.json" || exit 1
done
for r in "" "-run1"; do
  { echo "\$ env -u NODE_OPTIONS node examples/4.10/memory-fields.mts"
    env -u NODE_OPTIONS timeout 60 node $out/memory-fields.mts 2>&1
  } > $out/memory-fields-output$r.txt
  { echo "\$ env -u NODE_OPTIONS node examples/4.10/oom.mts"
    env -u NODE_OPTIONS timeout 60 node $out/oom.mts 2>&1
  } > $out/oom-output$r.txt
  { echo "\$ env -u NODE_OPTIONS node examples/4.10/heap-limit.mts"
    env -u NODE_OPTIONS timeout 120 node $out/heap-limit.mts 2>&1
  } > $out/heap-limit-samples$r.txt
  { echo "\$ env -u NODE_OPTIONS node examples/4.10/oom.mts --report"
    env -u NODE_OPTIONS timeout 60 node $out/oom.mts --report 2>&1
    { timeout 20 env -u NODE_OPTIONS node --max-old-space-size=48 $out/oom.mts child \
        2>/dev/null
      echo "shell status of the child run directly: $?"
    } 2>/dev/null
  } > $out/oom-samples$r.txt
done
echo '$ bash examples/4.10/probe-memory.sh (docs sentences)' > $out/memory-docs-output.txt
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
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#x60;/g, "`")
    .replace(/\s+/g, " ");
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
quote("process", /heapTotal and heapUsed refer to V8.s memory usage\./, "process");
quote("process", /external refers to the memory usage[^.]*\./, "process");
quote("process", /arrayBuffers refers to memory[\s\S]*?included in the external value\./,
  "process");
quote("process", /The process\.memoryUsage\(\) method iterates[^.]*\./, "process");
quote("v8", /heap_size_limit The value of heap_size_limit is[^.]*\./, "v8");
quote("cli", /As memory consumption approaches the limit[^.]*\./, "cli");
' >> $out/memory-docs-output.txt 2>&1
cp $out/memory-docs-output.txt $out/memory-docs-output-run1.txt
rm -rf "$dir"
echo "\$ pgrep -f 'node .*examples/4.10/'; ls <temp folder>" > $out/memory-leftovers-output.txt
{ pgrep -f 'node .*examples/4.10/' || echo "no process left"
  ls "$dir" 2>/dev/null || echo "removed"; } >> $out/memory-leftovers-output.txt
cp $out/memory-leftovers-output.txt $out/memory-leftovers-output-run1.txt
