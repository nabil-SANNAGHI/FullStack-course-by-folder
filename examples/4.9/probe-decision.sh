#!/usr/bin/env bash
# file: examples/4.9/probe-decision.sh
# Runs the 4.9.10 examples twice. The thread crash run is diffed; the start-up and
# memory comparison is a sample (saved in start-cost-samples*.txt, not diffed). Checks
# that no process is left and prints the worker_threads sentences about sockets (a transferred
# net.Server) and the environment (needs network). Run from the repository root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.9
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
timeout 60 curl -sS -m 50 -o "$dir/wt.json" \
  "https://nodejs.org/docs/latest-v26.x/api/worker_threads.json" || exit 1
for r in "" "-run1"; do
  { for m in plain handled; do
      echo "\$ node examples/4.9/thread-crash.mts $m"
      timeout 20 node $out/thread-crash.mts $m 2>&1
    done
  } > $out/thread-crash-output$r.txt
  { for n in 1 2 3; do
      echo "\$ env -u NODE_OPTIONS node examples/4.9/start-cost.mts (run $n)"
      env -u NODE_OPTIONS timeout 30 node $out/start-cost.mts 2>&1
    done
  } > $out/start-cost-samples$r.txt
done
sleep 1
diff $out/thread-crash-output.txt $out/thread-crash-output-run1.txt \
  && echo "thread-crash: runs identical"
echo "left: $(pgrep -fc '^[^ ]*node .*examples/4.9/(thread-crash|start-cost).mts')"
DIR="$dir" timeout 30 node -e '
const fs = require("node:fs");
const text = (s) => s.replace(/<pre>[\s\S]*?<\/pre>/g, " ").replace(/<[^>]+>/g, " ")
  .replace(/&#x3C;/g, "<").replace(/&#x27;/g, "\x27").replace(/\s+/g, " ").trim();
const all = [];
(function walk(n) {
  if (n && typeof n === "object") for (const k of Object.keys(n)) {
    if (k === "desc" && typeof n[k] === "string") all.push(text(n[k])); else walk(n[k]);
  }
})(JSON.parse(fs.readFileSync(process.env.DIR + "/wt.json", "utf8")));
const wrap = (s) => { let line = ""; const o = [];
  for (const w of s.split(" ")) {
    if ((line + " " + w).length > 86) { o.push(line); line = "    " + w; }
    else line = line === "" ? w : line + " " + w;
  }
  return [...o, line].join("\n"); };
const pick = (start, end) => {
  const t = all.find((x) => x.includes(start)) ?? "NOT FOUND: " + start;
  const i = t.indexOf(start);
  const cut = t.slice(i, t.indexOf(end, i) + end.length).replace(/> s /, "> ");
  return wrap("worker_threads: " + cut);
};
console.log(pick("<net.Server>", "transferList )"));
console.log(pick("Transferring a <net.Server> moves", "its listening socket"));
console.log(pick("This makes it possible", "pool of worker threads."));
console.log(pick("process.exit() does not stop", "single thread"));
' > $out/thread-docs-output.txt
cat $out/thread-docs-output.txt
