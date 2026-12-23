#!/usr/bin/env bash
# file: examples/4.9/probe-stop.sh
# Runs the 4.9.6 example twice, diffs the runs, checks that no sleeping child is left,
# and prints the kill sentences from the v26.x pages (needs network).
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
  { echo "node $(node -v)"
    echo '$ node examples/4.9/stop-tree.mts'
    timeout 60 node $out/stop-tree.mts 2>&1
    echo "live sleep children left: $(pgrep -fc '^sleep 61$')"
  } > $out/stop-tree-output$r.txt
done
diff $out/stop-tree-output.txt $out/stop-tree-output-run1.txt && echo "runs identical"
DIR="$dir" timeout 30 node -e '
const fs = require("node:fs");
const text = (s) => s.replace(/<pre>[\s\S]*?<\/pre>/g, " ").replace(/<[^>]+>/g, " ")
  .replace(/ ([,.])/g, "$1").replace(/&#x27;/g, "\x27").replace(/\s+/g, " ").trim();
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
const kill = find(load("child_process"),
  (n) => n.textRaw === "`subprocess.kill([signal])`", [])[0];
const t1 = text(kill.desc);
console.log("subprocess.kill:\n" + wrap(t1.slice(t1.indexOf("This function returns"),
  t1.indexOf("The ChildProcess"))));
console.log("subprocess.kill:\n" + wrap(t1.slice(t1.indexOf("On Linux, child"),
  t1.indexOf("This is likely"))));
const pk = find(load("process"),
  (n) => n.textRaw === "`process.kill(pid[, signal])`", []);
const t2 = text(pk[0].desc);
console.log("process.kill:\n" + wrap(t2.slice(t2.indexOf("Windows platforms"),
  t2.indexOf("Even though"))));
' > $out/stop-docs-output.txt
cat $out/stop-docs-output.txt
