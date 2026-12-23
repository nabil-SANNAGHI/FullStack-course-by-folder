#!/usr/bin/env bash
# file: examples/4.10/probe-not-a-fix.sh
# Runs the 4.10.9 examples twice. weakmap-ok and bigger-heap (without --samples) are
# diffed (-output*.txt); the weak cache table and the record counts depend on the
# collector's timing and the allocation rate, so they are samples (-samples*.txt, not
# diffed). Also saves the MDN sentences (WeakRef, FinalizationRegistry) and checks that
# the Node.js v26.x v8, cli and globals JSON pages do not mention either name. Needs
# network access. Run from the repository root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.10
dir=$(mktemp -d)
for page in v8 cli globals; do
  timeout 60 curl -sS -m 50 -o "$dir/$page.json" \
    "https://nodejs.org/docs/latest-v26.x/api/$page.json" || exit 1
done
for name in WeakRef FinalizationRegistry; do
  timeout 60 curl -sS -m 50 -o "$dir/$name.html" \
    "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/$name" \
    || exit 1
done
run() { env -u NODE_OPTIONS timeout 200 node "$@" 2>&1; }
for r in "" "-run1"; do
  { echo "\$ env -u NODE_OPTIONS node --expose-gc examples/4.10/weak-cache.mts"
    run --expose-gc $out/weak-cache.mts
  } > $out/weak-cache-samples$r.txt
  { echo "\$ env -u NODE_OPTIONS node --disable-warning=ExperimentalWarning \\"
    echo "    examples/4.10/weakmap-ok.mts"
    run --disable-warning=ExperimentalWarning $out/weakmap-ok.mts
  } > $out/weakmap-ok-output$r.txt
  { echo "\$ env -u NODE_OPTIONS node examples/4.10/bigger-heap.mts"
    run $out/bigger-heap.mts
  } > $out/bigger-heap-output$r.txt
  { echo "\$ env -u NODE_OPTIONS node examples/4.10/bigger-heap.mts --samples"
    run $out/bigger-heap.mts --samples
  } > $out/bigger-heap-samples$r.txt
done
echo '$ bash examples/4.10/probe-not-a-fix.sh (MDN sentences, Node.js docs search)' \
  > $out/not-a-fix-docs-output.txt
DIR="$dir" timeout 60 node -e '
const fs = require("node:fs");
const text = (name) => fs.readFileSync(process.env.DIR + "/" + name + ".html", "utf8")
  .replace(/<[^>]*>/g, " ").replace(/&#x27;/g, "\x27").replace(/&quot;/g, "\"")
  .replace(/&amp;/g, "&").replace(/\s+/g, " ");
const wrap = (line) => {
  const out = [];
  let cur = "";
  for (const word of line.split(" ")) {
    if ((cur + " " + word).length > 86) { out.push(cur); cur = "    " + word; }
    else cur = cur === "" ? word : cur + " " + word;
  }
  return [...out, cur].join("\n");
};
const say = (label, page, re) => {
  const m = re.exec(text(page));
  if (m === null) throw new Error("no sentence " + re + " in " + page);
  console.log(wrap(label + " | " + m[0].trim()));
};
say("MDN FinalizationRegistry", "FinalizationRegistry",
  /When a registered object is reclaimed, any cleanup callbacks for it may be called[^.]*\./);
say("MDN FinalizationRegistry", "FinalizationRegistry",
  /Developers shouldn\x27t rely on cleanup callbacks for essential program logic\./);
say("MDN WeakRef", "WeakRef",
  /A WeakRef might never return undefined from deref[^.]*\./);
say("MDN WeakRef", "WeakRef",
  /that target object will not be reclaimed until the end of the current JavaScript job/);
for (const page of ["v8", "cli", "globals"]) {
  const raw = fs.readFileSync(process.env.DIR + "/" + page + ".json", "utf8");
  const hits = (raw.match(/WeakRef|FinalizationRegistry/g) ?? []).length;
  console.log(wrap(`nodejs.org v26.x ${page}.json: mentions of WeakRef or ` +
    `FinalizationRegistry: ${hits}`));
}
' >> $out/not-a-fix-docs-output.txt 2>&1
cp $out/not-a-fix-docs-output.txt $out/not-a-fix-docs-output-run1.txt
rm -rf "$dir"
leftovers=$out/not-a-fix-leftovers-output.txt
echo "\$ pgrep -f 'node .*examples/4.10/'; find . -name '*.heapsnapshot'" > $leftovers
{ pgrep -f 'node .*examples/4.10/' || echo "no process left"
  find . -name node_modules -prune -o -name '*.heapsnapshot' -print | grep . || \
    echo "no .heapsnapshot file in the repository"; } >> $leftovers
cp $leftovers $out/not-a-fix-leftovers-output-run1.txt
