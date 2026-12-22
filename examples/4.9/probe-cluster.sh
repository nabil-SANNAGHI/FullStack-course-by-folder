#!/usr/bin/env bash
# file: examples/4.9/probe-cluster.sh
# Runs the 4.9.7 example four ways (policy x connection) twice, saves both runs, compares
# them after normalising what varies (the SCHED_NONE counts; which worker got the
# keep-alive socket), checks that no worker is left, and prints the cluster docs
# sentences from the v26.x page (needs network). Run from the repository root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.9
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
timeout 60 curl -sS -m 50 -o "$dir/cluster.json" \
  "https://nodejs.org/docs/latest-v26.x/api/cluster.json" || exit 1
for r in "" "-run1"; do
  { echo "node $(node -v)"
    for args in "rr close" "none close" "rr keepalive" "none keepalive"; do
      echo "\$ node examples/4.9/cluster-share.mts $args"
      timeout 60 node $out/cluster-share.mts $args 2>&1
    done
    echo "cluster workers left: $(pgrep -fc 'examples/4.9/cluster-share.mts')"
  } > $out/cluster-share-output$r.txt
done
norm() {
  awk '/^policy / {head = $0}
       /^worker / && head ~ /SCHED_NONE, close/ {print "worker N: sample"; next}
       /^worker / && head ~ /keepalive/ \
         {if ($3 != 0) print "the one busy worker: 40"; next}
       {print}' "$1"
}
diff <(norm $out/cluster-share-output.txt) <(norm $out/cluster-share-output-run1.txt) \
  && echo "runs identical after normalising SCHED_NONE counts and the keep-alive worker"
DIR="$dir" timeout 30 node -e '
const fs = require("node:fs");
const text = (s) => s.replace(/<pre>[\s\S]*?<\/pre>/g, " ").replace(/<[^>]+>/g, " ")
  .replace(/ ([,.])/g, "$1").replace(/&#x27;/g, "\x27").replace(/&quot;/g, "\"")
  .replace(/\s+/g, " ").trim();
const all = [];
(function walk(n) {
  if (n && typeof n === "object") {
    for (const k of Object.keys(n)) {
      if (k === "desc" && typeof n[k] === "string") all.push(text(n[k]));
      else walk(n[k]);
    }
  }
})(JSON.parse(fs.readFileSync(process.env.DIR + "/cluster.json", "utf8")));
const t = all.join(" ");
const wrap = (s) => { let line = ""; const o = [];
  for (const w of s.split(" ")) {
    if ((line + " " + w).length > 86) { o.push(line); line = "    " + w; }
    else line = line === "" ? w : line + " " + w;
  }
  return [...o, line].join("\n"); };
const cut = (a, b) => wrap(t.slice(t.indexOf(a), t.indexOf(b)).trim());
console.log("routing:\n" + cut("Node.js does not provide routing logic.",
  "Because workers are all"));
console.log("policies:\n" + cut("The cluster module supports two methods",
  "The second approach should"));
console.log("why:\n" + cut("Loads have been observed", "Because server.listen()"));
console.log("default:\n" + cut("SCHED_RR is the default", "Windows will change"));
' > $out/cluster-docs-output.txt
cat $out/cluster-docs-output.txt
