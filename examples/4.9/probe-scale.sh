#!/usr/bin/env bash
# file: examples/4.9/probe-scale.sh
# Runs the 4.9.9 examples twice. Throughput, latency and memory are samples (saved in
# *-samples*.txt, not diffed); the state run and the core count are diffed. Which
# worker takes the first connection is not fixed, so the state output renames worker
# ids W1, W2, ... in order of appearance (as probe-cluster.sh does for its counts).
# Checks that no worker is left and prints the os docs sentences (needs network). Run
# from the repository root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.9
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
timeout 60 curl -sS -m 50 -o "$dir/os.json" \
  "https://nodejs.org/docs/latest-v26.x/api/os.json" || exit 1
rename() { # worker ids W1, W2, ... in order of first appearance
  node -e 'const m = new Map(); const t = require("node:fs").readFileSync(0, "utf8");
    process.stdout.write(t.replace(/(worker |@)(\d+)/g, (_, a, n) =>
      a + "W" + (m.get(n) ?? (m.set(n, m.size + 1), m.size))));'
}
for r in "" "-run1"; do
  { echo "node $(node -v)"
    echo "\$ node examples/4.9/cores.mts"
    timeout 20 node $out/cores.mts
  } > $out/cores-output$r.txt
  { echo "\$ node examples/4.9/scale-state.mts"
    timeout 60 node $out/scale-state.mts 2>&1 | rename
  } > $out/scale-state-output$r.txt
  { for n in 1 2 3; do
      echo "\$ env -u NODE_OPTIONS node examples/4.9/scale-memory.mts (run $n)"
      env -u NODE_OPTIONS timeout 60 node $out/scale-memory.mts 2>&1
    done
  } > $out/scale-memory-samples$r.txt
  { for n in 1 2 3; do
      echo "\$ for w in 1 2 4 8; do node examples/4.9/scale-cpu-io.mts \$w; done (run $n)"
      for w in 1 2 4 8; do
        timeout 100 node $out/scale-cpu-io.mts $w 2>&1
      done
    done
  } > $out/scale-cpu-io-samples$r.txt
  sleep 1
  echo "workers left: $(pgrep -fc '^[^ ]*node .*examples/4.9/scale-[a-z-]+.mts')" \
    >> $out/scale-state-output$r.txt
done
for f in cores scale-state; do
  diff $out/$f-output.txt $out/$f-output-run1.txt && echo "$f: runs identical"
done
DIR="$dir" timeout 30 node -e '
const fs = require("node:fs");
const text = (s) => s.replace(/<pre>[\s\S]*?<\/pre>/g, " ").replace(/<[^>]+>/g, " ")
  .replace(/ ([,.])/g, "$1").replace(/&#x27;/g, "\x27").replace(/&quot;/g, "\"")
  .replace(/\s+/g, " ").trim();
const all = [];
(function walk(n) {
  if (n && typeof n === "object") for (const k of Object.keys(n)) {
    if (k === "desc" && typeof n[k] === "string") all.push(text(n[k])); else walk(n[k]);
  }
})(JSON.parse(fs.readFileSync(process.env.DIR + "/os.json", "utf8")));
const wrap = (s) => { let line = ""; const o = [];
  for (const w of s.split(" ")) {
    if ((line + " " + w).length > 86) { o.push(line); line = "    " + w; }
    else line = line === "" ? w : line + " " + w;
  }
  return [...o, line].join("\n"); };
for (const start of ["Returns an estimate of the default amount of parallelism",
  "Returns an array of objects containing information about each logical CPU",
  "os.cpus().length should not be used"]) {
  const t = all.find((x) => x.includes(start)) ?? "NOT FOUND: " + start;
  const i = t.indexOf(start);
  console.log(wrap(t.slice(i, i + 260)) + "\n");
}
' > $out/os-docs-output.txt
cat $out/os-docs-output.txt
