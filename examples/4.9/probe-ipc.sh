#!/usr/bin/env bash
# file: examples/4.9/probe-ipc.sh
# Runs the 4.9.5 examples twice and diffs the runs; prints the docs sentences about
# advanced serialization and process.send from the v26.x pages (needs network).
# Run from the repository root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.9
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
for page in child_process process; do
  timeout 60 curl -sS -m 50 -o "$dir/$page.json" \
    "https://nodejs.org/docs/latest-v26.x/api/$page.json" || exit 1
done
for r in "" "-run1"; do
  for f in ipc-modes ipc-request-id ipc-alive; do
    { echo "\$ node examples/4.9/$f.mts"
      timeout 60 node $out/$f.mts 2>&1 | sed -f examples/4.6/trim.sed
    } > $out/$f-output$r.txt
  done
  bash $out/ipc-types.sh > $out/ipc-types-output$r.txt
done
for f in ipc-modes ipc-request-id ipc-alive ipc-types; do
  diff $out/$f-output.txt $out/$f-output-run1.txt && echo "$f: runs identical"
done
DIR="$dir" timeout 30 node -e '
const fs = require("node:fs");
const text = (s) => s.replace(/<[^>]+>/g, " ").replace(/ ([,.])/g, "$1")
  .replace(/&#x27;/g, "\x27").replace(/&quot;/g, "\"").replace(/\s+/g, " ").trim();
const find = (n, pred, out) => {
  if (pred(n)) out.push(n);
  for (const k of Object.keys(n)) {
    if (Array.isArray(n[k])) n[k].forEach((c) => find(c, pred, out));
  }
  return out;
};
const load = (p) =>
  JSON.parse(fs.readFileSync(process.env.DIR + "/" + p + ".json", "utf8"));
const wrap = (t) => { let line = ""; const o = [];
  for (const w of t.split(" ")) {
    if ((line + " " + w).length > 86) { o.push(line); line = "    " + w; }
    else line = line === "" ? w : line + " " + w;
  }
  return [...o, line].join("\n").replace(/ +$/gm, ""); };
const adv = find(load("child_process"), (n) => n.name === "advanced_serialization", []);
const t1 = text(adv[0].desc);
console.log("advanced_serialization:\n" + wrap(t1.slice(t1.indexOf("This is generally"),
  t1.indexOf("However"))));
const send = find(load("process"), (n) => n.name === "send" && n.type === "method", []);
const t2 = text(send[0].desc);
console.log("process.send:\n" + wrap(t2.slice(t2.indexOf("If Node.js was not"),
  t2.indexOf("The message goes"))));
' > $out/ipc-docs-output.txt
cat $out/ipc-docs-output.txt
