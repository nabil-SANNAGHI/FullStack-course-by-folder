#!/usr/bin/env bash
# file: examples/4.10/probe-shapes.sh
# Runs the 4.10.8 examples twice. The live counts, listener counts, timeout counts and
# the three-snapshot lists are diffed (leak-shapes-output*.txt, leak-shapes-snapshots-
# output*.txt); the read time is a sample (leak-shapes-snapshots-samples*.txt, not
# diffed). Also saves one --trace-warnings run, the ExperimentalWarning line and the
# docs sentences from the v26.x events, v8 and async_context JSON pages. Snapshots go
# into a temp folder that the example removes; the probe then looks for leftover
# processes and .heapsnapshot files. Needs network access. Run from the repository root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.10
dir=$(mktemp -d)
for page in events v8 async_context; do
  timeout 60 curl -sS -m 50 -o "$dir/$page.json" \
    "https://nodejs.org/docs/latest-v26.x/api/$page.json" || exit 1
done
run() { env -u NODE_OPTIONS timeout 200 node "$@" 2>&1; }
for r in "" "-run1"; do
  { echo "\$ env -u NODE_OPTIONS node --disable-warning=ExperimentalWarning \\"
    echo "    examples/4.10/leak-shapes.mts"
    run --disable-warning=ExperimentalWarning $out/leak-shapes.mts
  } > $out/leak-shapes-output$r.txt
  { echo "\$ env -u NODE_OPTIONS node examples/4.10/leak-shapes-snapshots.mts"
    run $out/leak-shapes-snapshots.mts
  } > $out/leak-shapes-snapshots-output$r.txt
  { echo "\$ env -u NODE_OPTIONS node examples/4.10/leak-shapes-snapshots.mts --samples"
    run $out/leak-shapes-snapshots.mts --samples
  } > $out/leak-shapes-snapshots-samples$r.txt
  { echo "\$ node --trace-warnings examples/4.10/warn-trace.mts (pid and path replaced)"
    run --trace-warnings $out/warn-trace.mts | head -9 |
      sed -e 's/(node:[0-9]*)/(node:<pid>)/' -e "s#file://$PWD#<repo>#" |
      sed -e 's/ detected\. 11 / detected.\n    11 /' \
        -e 's/\. MaxListeners is/.\n    MaxListeners is/'
  } > $out/warn-trace-output$r.txt
done
echo '$ bash examples/4.10/probe-shapes.sh (docs sentences, ExperimentalWarning)' \
  > $out/leak-shapes-docs-output.txt
DIR="$dir" timeout 60 node -e '
const fs = require("node:fs");
const clean = (s) => s.replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "\x27")
  .replace(/&#x3C;/g, "<").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
  .replace(/&#x60;/g, "`").replace(/\s+/g, " ").trim();
const wrap = (line) => {
  const out = [];
  let cur = "";
  for (const word of line.split(" ")) {
    if ((cur + " " + word).length > 86) { out.push(cur); cur = "    " + word; }
    else cur = cur === "" ? word : cur + " " + word;
  }
  return [...out, cur].join("\n");
};
const find = (page, raw) => {
  let hit = null;
  const walk = (n) => {
    if (!n || typeof n !== "object") return;
    if ((n.textRaw ?? "") === raw) hit = hit ?? n;
    for (const k of Object.keys(n)) if (Array.isArray(n[k])) n[k].forEach(walk);
  };
  walk(JSON.parse(fs.readFileSync(process.env.DIR + "/" + page + ".json", "utf8")));
  if (hit === null) throw new Error("no entry " + raw);
  return clean(hit.desc ?? "");
};
const say = (label, page, raw, re) => {
  const m = re.exec(find(page, raw));
  if (m === null) throw new Error("no sentence " + re + " in " + raw);
  console.log(wrap(label + " | " + m[0]));
};
say("events.defaultMaxListeners", "events", "`events.defaultMaxListeners`",
  /By default, a maximum of 10 listeners[^.]*\./);
say("events.defaultMaxListeners", "events", "`events.defaultMaxListeners`",
  /This is not a hard limit\./);
say("events.defaultMaxListeners", "events", "`events.defaultMaxListeners`",
  /defaultMaxListeners has no effect on AbortSignal instances\./);
say("events.defaultMaxListeners", "events", "`events.defaultMaxListeners`",
  /per default AbortSignal instances will not warn\./);
say("events.getEventListeners", "events",
  "`events.getEventListeners(emitterOrTarget, eventName)`",
  /This is useful for debugging and diagnostic purposes\./);
say("v8.queryObjects", "v8", "`v8.queryObjects(ctor[, options])`",
  /after a full garbage collection, which can be useful for memory leak [^.]*\./);
say("v8.queryObjects", "v8", "`v8.queryObjects(ctor[, options])`",
  /this API does not return raw references to the objects found\./);
say("AsyncLocalStorage.bind", "async_context",
  "Static method: `AsyncLocalStorage.bind(fn)`",
  /Binds the given function to the current execution context\./);
' >> $out/leak-shapes-docs-output.txt 2>&1
env -u NODE_OPTIONS timeout 30 node -e \
  "require('node:v8').queryObjects(class A {}, { format: 'count' })" 2>&1 |
  head -1 | sed -e 's/(node:[0-9]*)/(node:<pid>)/' \
    -e 's/ is an experimental/\n    is an experimental/' \
    >> $out/leak-shapes-docs-output.txt
cp $out/leak-shapes-docs-output.txt $out/leak-shapes-docs-output-run1.txt
rm -rf "$dir"
leftovers=$out/leak-shapes-leftovers-output.txt
echo "\$ pgrep -f 'node .*examples/4.10/'; find . -name '*.heapsnapshot';" \
  "ls /tmp | grep shapes-" > $leftovers
{ pgrep -f 'node .*examples/4.10/' || echo "no process left"
  find . -name node_modules -prune -o -name '*.heapsnapshot' -print | grep . || \
    echo "no .heapsnapshot file in the repository"
  ls /tmp | grep 'shapes-' || echo "no temp folder left"; } >> $leftovers
cp $leftovers $out/leak-shapes-leftovers-output-run1.txt
