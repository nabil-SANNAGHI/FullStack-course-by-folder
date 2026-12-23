#!/usr/bin/env bash
# file: examples/4.9/probe-limits.sh
# Runs the 4.9.3 examples and child-abort.mts (used in 4.9.11) twice and diffs the runs;
# prints the DEP0209 sentences from the v26.x deprecations page and the abort sentences
# from the child_process page (needs network). Run from the repository root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.9
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
timeout 60 curl -sS -m 50 -o "$dir/d.json" \
  https://nodejs.org/docs/latest-v26.x/api/deprecations.json || exit 1
timeout 60 curl -sS -m 50 -o "$dir/cp.json" \
  https://nodejs.org/docs/latest-v26.x/api/child_process.json || exit 1
node $out/abort-docs.mjs "$dir/cp.json" > $out/abort-docs-output.txt || exit 1
cat $out/abort-docs-output.txt
for r in "" "-run1"; do
  for f in child-limits child-timedout child-abort; do
    { echo "node $(node -v)"
      echo "\$ node examples/4.9/$f.mts"
      timeout 60 node examples/4.9/$f.mts 2>&1
    } > $out/$f-output$r.txt
  done
  bash $out/child-types.sh > $out/child-types-output$r.txt
  { echo '$ bash examples/4.9/probe-limits.sh'
    DIR="$dir" timeout 60 node -e '
  const fs = require("node:fs");
  const find = (n, out) => {
    if ((n.name ?? "").startsWith("dep0209")) out.push(n);
    for (const k of Object.keys(n)) {
      if (Array.isArray(n[k])) n[k].forEach((c) => find(c, out));
    }
    return out;
  };
  const [n] = find(JSON.parse(fs.readFileSync(process.env.DIR + "/d.json", "utf8")), []);
  const text = n.desc.replace(/<pre>[\s\S]*?<\/pre>/g, " ").replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ");
  const wrap = (t) => {
    const out = [];
    let line = "";
    for (const w of t.split(" ")) {
      if ((line + " " + w).length > 84) { out.push(line); line = "    " + w; }
      else line = line === "" ? w : line + " " + w;
    }
    return [...out, line].join("\n");
  };
  console.log("DEP0209 changes:", n.meta.changes.map((c) => c.version + " " +
    c.description).join("; "));
  console.log(wrap("text: " + text.trim()));
  console.log("spawn example marked Deprecated: " +
    /Deprecated[\s\S]*spawn\(command, args, \{ signal/.test(n.desc));
  '
  } > $out/dep0209-output$r.txt 2>&1
done
for f in child-limits child-timedout child-abort child-types dep0209; do
  diff $out/$f-output.txt $out/$f-output-run1.txt && echo "$f: two runs identical"
done
sleep 1
echo "leftover: $(pgrep -fc '^[^ ]*node (.*examples/4.9/child-[a-z]+\.mts|-e .*setInterval)')"
