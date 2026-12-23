#!/usr/bin/env bash
# file: examples/4.11/probe-cluster-stop.sh
# WARNING: this script overwrites the saved output files of its example (and their
# -run1 twins) in examples/4.11; run it to re-save them, then read `git diff`.
# Runs examples/4.11/cluster-stop.mts twice. Its stdout is the output (diffed); its
# stderr, the stop times, is the sample file. Quotes the cluster docs sentences from
# the v26.x JSON page. Checks that no example process is left. Needs network access
# for the docs. Run from the repository root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.11
dir=$(mktemp -d)
timeout 60 curl -sS -m 50 -o "$dir/cluster.json" \
  "https://nodejs.org/docs/latest-v26.x/api/cluster.json" || exit 1
for r in "" "-run1"; do
  { echo '$ node examples/4.11/cluster-stop.mts'
    env -u NODE_OPTIONS timeout 60 node $out/cluster-stop.mts \
      2>"$out/cluster-stop-samples$r.txt"
  } > $out/cluster-stop-output$r.txt
done
echo '$ bash examples/4.11/probe-cluster-stop.sh (docs sentences)' \
  > $out/cluster-stop-docs-output.txt
DIR="$dir" timeout 60 node -e '
const fs = require("node:fs");
const clean = (s) => s.replace(/<[^>]+>/g, "").replace(/&#x27;/g, "\x27")
  .replace(/&#x3C;/g, "<").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
  .replace(/&#x60;/g, "`").replace(/\s+/g, " ");
const find = (node, path, trail = []) => {
  if (!node || typeof node !== "object") return undefined;
  const here = [...trail, node.name ?? node.textRaw ?? ""].join(">");
  if (here === path && node.type !== "event") return node;
  for (const key of Object.keys(node)) {
    if (!Array.isArray(node[key])) continue;
    for (const child of node[key]) {
      const hit = find(child, path, [...trail, node.name ?? node.textRaw ?? ""]);
      if (hit) return hit;
    }
  }
  return undefined;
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
const root = JSON.parse(fs.readFileSync(process.env.DIR + "/cluster.json", "utf8"));
const quote = (path, from, to) => {
  const node = find(root, ">cluster>" + path);
  if (!node) throw new Error("no entry " + path);
  const t = clean(node.desc ?? "");
  const start = t.indexOf(from);
  const end = t.indexOf(to, start);
  if (start < 0 || end < 0) throw new Error("no text in " + path + ": " + from);
  console.log(wrap(`${path} | ${t.slice(start, end + to.length)}`));
};
quote("Worker>disconnect", "In a worker, this function will close all servers",
  "disconnect the IPC channel.");
quote("Worker>disconnect", "The above applies only to server connections",
  "before exiting.");
quote("Worker>kill", "The kill() function kills the worker process",
  "graceful disconnect");
quote("Worker>exitedAfterDisconnect", "This property is true",
  "it is false.");
' >> $out/cluster-stop-docs-output.txt
rm -rf "$dir"
{ echo "leftover example processes:"
  pgrep -f '^[^ ]*node .*examples/4.11/cluster-stop' || echo "none"
  ls "$dir" 2>/dev/null || echo "removed"
} > $out/cluster-stop-clean-output.txt
