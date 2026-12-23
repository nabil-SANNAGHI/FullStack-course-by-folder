#!/usr/bin/env bash
# file: examples/4.10/probe-timing.sh
# Runs the 4.10.5 examples twice. The checks are diffed; the durations and heapUsed are
# samples (saved in timerify-samples*.txt and marks-samples*.txt, not diffed). Quotes the
# docs sentences from the v26.x JSON pages. Checks that no child is left and the temp
# folder is removed. Needs network access for the docs. Run from the repository root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.10
dir=$(mktemp -d)
for page in perf_hooks diagnostics_channel; do
  timeout 60 curl -sS -m 50 -o "$dir/$page.json" \
    "https://nodejs.org/docs/latest-v26.x/api/$page.json" || exit 1
done
for r in "" "-run1"; do
  { echo "\$ env -u NODE_OPTIONS node examples/4.10/timerify.mts"
    env -u NODE_OPTIONS timeout 60 node $out/timerify.mts 2>&1
  } > $out/timerify-output$r.txt
  { echo "\$ env -u NODE_OPTIONS node examples/4.10/timerify.mts --samples"
    env -u NODE_OPTIONS timeout 60 node $out/timerify.mts --samples 2>&1
  } > $out/timerify-samples$r.txt
  { echo "\$ env -u NODE_OPTIONS node examples/4.10/marks-buffer.mts"
    env -u NODE_OPTIONS timeout 60 node $out/marks-buffer.mts 2>&1
  } > $out/marks-buffer-output$r.txt
  { echo "\$ env -u NODE_OPTIONS node examples/4.10/marks-buffer.mts --samples"
    env -u NODE_OPTIONS timeout 60 node $out/marks-buffer.mts --samples 2>&1
  } > $out/marks-samples$r.txt
  { echo "\$ env -u NODE_OPTIONS node examples/4.10/channel-timing.mts"
    env -u NODE_OPTIONS timeout 60 node $out/channel-timing.mts 2>&1
  } > $out/channel-timing-output$r.txt
done
echo '$ bash examples/4.10/probe-timing.sh (docs sentences)' > $out/timing-docs-output.txt
DIR="$dir" timeout 60 node -e '
const fs = require("node:fs");
const clean = (s) => s.replace(/<[^>]+>/g, "").replace(/&#x27;/g, "\x27")
  .replace(/&#x3C;/g, "<").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
  .replace(/&#x60;/g, "`").replace(/\s+/g, " ").trim();
const find = (page, label) => {
  const file = process.env.DIR + "/" + page + ".json";
  const json = JSON.parse(fs.readFileSync(file, "utf8"));
  let hit = null;
  const walk = (n) => {
    if (!n || typeof n !== "object") return;
    if ((n.textRaw ?? "").startsWith(label)) hit = hit ?? n;
    for (const k of Object.keys(n)) if (Array.isArray(n[k])) n[k].forEach(walk);
  };
  walk(json);
  if (hit === null) throw new Error("no entry " + label);
  return hit;
};
const wrap = (line) => {
  const out = [];
  let cur = "";
  for (const word of line.split(" ")) {
    if ((cur + " " + word).length > 86) { out.push(cur); cur = "    " + word; }
    else cur = cur === "" ? word : cur + " " + word;
  }
  return [...out, cur].join("\n");
};
const say = (page, label, re, name) => {
  const m = re.exec(clean(find(page, label).desc ?? ""));
  if (m === null) throw new Error("no text " + re + " in " + label);
  console.log(wrap(name + " | " + m[0]));
};
const mark = /When the observation.*?performance\.clearMarks\./;
say("perf_hooks", "`performance.mark(", mark, "mark");
const fin = /If the wrapped function returns a promise[^.]*\./;
say("perf_hooks", "`perf_hooks.timerify(", fin, "timerify");
const sub = /This message handler[^.]*\./;
say("diagnostics_channel", "`diagnostics_channel.subscribe(", sub, "subscribe");
const ver = (page, label) => find(page, label).meta.changes.map((c) =>
  [c.version].flat().join("/") + ": " + c.description.replace(/\.$/, "")).join("; ");
const tc = ver("diagnostics_channel", "`diagnostics_channel.tracingChannel(");
console.log(wrap("tracingChannel | " + tc));
const tf = ver("perf_hooks", "`performance.timerify(").split("; ").slice(-2);
console.log(wrap("timerify | " + tf.join("; ")));
const http = find("diagnostics_channel", "HTTP");
console.log("built-in HTTP channels | Stability " + http.stability + " " +
  http.stabilityText);
const ev = find("diagnostics_channel", "Event: `\x27http.server.request.start");
console.log("request.start | " + ev.params.map((p) => p.name).join(", "));
' >> $out/timing-docs-output.txt 2>&1
cp $out/timing-docs-output.txt $out/timing-docs-output-run1.txt
rm -rf "$dir"
leftovers=$out/timing-leftovers-output.txt
echo "\$ pgrep -f 'node .*examples/4.10/'; ls <temp folder>" > $leftovers
{ pgrep -f 'node .*examples/4.10/' || echo "no process left"
  ls "$dir" 2>/dev/null || echo "removed"; } >> $leftovers
cp $leftovers $out/timing-leftovers-output-run1.txt
