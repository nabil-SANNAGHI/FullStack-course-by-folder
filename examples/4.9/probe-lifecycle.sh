#!/usr/bin/env bash
# file: examples/4.9/probe-lifecycle.sh
# Runs the 4.9.8 examples twice, normalises pids and times, diffs the runs, checks that
# no worker is left, and prints the worker_threads and cluster docs sentences (needs
# network). Run from the repository root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.9
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
for page in cluster worker_threads; do
  timeout 60 curl -sS -m 50 -o "$dir/$page.json" \
    "https://nodejs.org/docs/latest-v26.x/api/$page.json" || exit 1
done
# keeps msg, worker and the other fields; drops time, level, pid and the error object
norm() { sed -E 's/"time":"[^"]*",//; s/"level":"[^"]*",//; s/,"pid":[0-9]+//;
  s/,"error":\{.*\}\}$/}/'; }
for r in "" "-run1"; do
  { for m in kill kill9 disc exit; do
      echo "\$ node examples/4.9/worker-events.mts $m"
      timeout 20 node $out/worker-events.mts $m 2>&1
    done
  } > $out/worker-events-output$r.txt
  { for m in log exit; do
      echo "\$ node examples/4.9/worker-handler.mts $m"
      timeout 20 node $out/worker-handler.mts $m 2>&1 | norm
    done
  } > $out/worker-handler-output$r.txt
  { for m in crash config; do
      echo "\$ node examples/4.9/restart-loop.mts $m"
      timeout 20 node $out/restart-loop.mts $m 2>&1 | norm
    done
    sleep 1
    pat='^[^ ]*node .*examples/4.9/(worker|restart)-[a-z]+.mts'
    echo "workers left: $(pgrep -fc "$pat")"
  } > $out/restart-loop-output$r.txt
done
for f in worker-events worker-handler restart-loop; do
  diff $out/$f-output.txt $out/$f-output-run1.txt && echo "$f: runs identical"
done
DIR="$dir" timeout 30 node -e '
const fs = require("node:fs");
const text = (s) => s.replace(/<pre>[\s\S]*?<\/pre>/g, " ").replace(/<[^>]+>/g, " ")
  .replace(/ ([,.])/g, "$1").replace(/&#x27;/g, "\x27").replace(/&quot;/g, "\"")
  .replace(/\s+/g, " ").trim();
const all = (page) => { const o = [];
  (function walk(n) {
    if (n && typeof n === "object") for (const k of Object.keys(n)) {
      if (k === "desc" && typeof n[k] === "string") o.push(text(n[k])); else walk(n[k]);
    }
  })(JSON.parse(fs.readFileSync(process.env.DIR + "/" + page + ".json", "utf8")));
  return o; };
const wrap = (s) => { let line = ""; const o = [];
  for (const w of s.split(" ")) {
    if ((line + " " + w).length > 86) { o.push(line); line = "    " + w; }
    else line = line === "" ? w : line + " " + w;
  }
  return [...o, line].join("\n"); };
const sentence = (page, start) => {
  for (const t of all(page)) {
    const i = t.indexOf(start);
    if (i >= 0) {
      const j = t.indexOf(". ", i);
      return wrap(t.slice(i, j < 0 ? undefined : j + 1));
    }
  }
  return "NOT FOUND: " + start;
};
for (const [p, s] of [
  ["cluster", "It is the application"], ["cluster", "can be used to restart"],
  ["cluster", "It also may be useful to implement a timeout"],
  ["cluster", "This property is true if the worker exited due"],
  ["cluster", "The kill() function kills"],
  ["cluster", "In the primary worker, it does this"],
  ["worker_threads", "The \x27error\x27 event is emitted"],
  ["worker_threads", "The \x27exit\x27 event is emitted"],
]) console.log(p + ":\n" + sentence(p, s));
' > $out/worker-docs-output.txt
cat $out/worker-docs-output.txt
