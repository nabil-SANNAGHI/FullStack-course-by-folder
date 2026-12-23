#!/usr/bin/env bash
# file: examples/4.9/probe-shell.sh
# Runs the 4.9.4 examples twice (the warning goes through 2>&1) and prints the
# DEP0190 text from the v26.x deprecations page (needs network). Run from the root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.9
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
timeout 60 curl -sS -m 50 -o "$dir/d.json" \
  https://nodejs.org/docs/latest-v26.x/api/deprecations.json || exit 1
for r in "" "-run1"; do
  {
    echo "node $(node -v)"
    echo '$ node examples/4.9/shell-injection.mts'
    timeout 30 node $out/shell-injection.mts 2>&1
  } > $out/shell-output$r.txt
  {
    echo '$ node examples/4.9/shell-flag.mts'
    timeout 30 node $out/shell-flag.mts 2>&1 \
      | sed -E 's/^\(node:[0-9]+\)/(node:<pid>)/' | fold -s -w 86 | sed 's/ *$//'
  } > $out/shell-flag-output$r.txt
done
for f in shell shell-flag; do
  diff $out/$f-output.txt $out/$f-output-run1.txt && echo "$f: runs identical"
done
DIR="$dir" timeout 30 node -e '
const d = JSON.parse(require("node:fs").readFileSync(process.env.DIR + "/d.json"));
const found = [];
const walk = (n) => {
  if (n && typeof n === "object") {
    if ((n.name ?? "").startsWith("dep0190")) found.push(n);
    for (const k of Object.keys(n)) if (Array.isArray(n[k])) n[k].forEach(walk);
  }
};
walk(d);
const t = found[0].desc.replace(/<[^>]+>/g, "").replace(/&#x27;/g, "\x27")
  .replace(/&quot;/g, "\"").replace(/\s+/g, " ").trim();
let line = "";
for (const w of t.split(" ")) {
  if ((line + " " + w).length > 86) { console.log(line); line = w; }
  else line = line === "" ? w : line + " " + w;
}
console.log(line);
' > $out/dep0190-output.txt
cat $out/dep0190-output.txt
