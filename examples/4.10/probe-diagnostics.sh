#!/usr/bin/env bash
# file: examples/4.10/probe-diagnostics.sh
# Runs the 4.10.10 examples twice. The checks (report-probe, inspect-signal,
# cluster-signal) are diffed (-output*.txt); the report timings are samples
# (report-samples*.txt, not diffed). Quotes the sentences of the Node.js v26.x report,
# cli and process JSON pages. Each example kills its children by pid and removes its
# temp folder; the probe then looks for leftover processes and report or snapshot
# files. Needs network access for the docs. Run from the repository root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.10
dir=$(mktemp -d)
for page in report cli process; do
  timeout 60 curl -sS -m 50 -o "$dir/$page.json" \
    "https://nodejs.org/docs/latest-v26.x/api/$page.json" || exit 1
done
run() { env -u NODE_OPTIONS timeout 120 node "$@" 2>&1; }
for r in "" "-run1"; do
  { echo "\$ env -u NODE_OPTIONS node examples/4.10/report-probe.mts"
    run $out/report-probe.mts
  } > $out/report-output$r.txt
  { echo "\$ env -u NODE_OPTIONS node examples/4.10/report-probe.mts --samples"
    run $out/report-probe.mts --samples
  } > $out/report-samples$r.txt
  { echo "\$ node examples/4.10/inspect-signal.mts"
    timeout 120 node $out/inspect-signal.mts 2>&1
  } > $out/inspect-signal-output$r.txt
  { echo "\$ env -u NODE_OPTIONS node examples/4.10/cluster-signal.mts"
    run $out/cluster-signal.mts
  } > $out/cluster-signal-output$r.txt
done
echo '$ bash examples/4.10/probe-diagnostics.sh (docs sentences)' \
  > $out/diagnostics-docs-output.txt
DIR="$dir" timeout 60 node -e '
const fs = require("node:fs");
const clean = (s) => s.replace(/<[^>]+>/g, "").replace(/&#x27;/g, "\x27")
  .replace(/&#x3C;/g, "<").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
  .replace(/&#x60;/g, "`").replace(/\s+/g, " ").trim();
const load = (page) =>
  JSON.parse(fs.readFileSync(process.env.DIR + "/" + page + ".json", "utf8"));
const find = (page, label) => {
  let hit = null;
  const walk = (n) => {
    if (!n || typeof n !== "object") return;
    if ((n.textRaw ?? "") === label) hit = hit ?? n;
    for (const k of Object.keys(n)) if (Array.isArray(n[k])) n[k].forEach(walk);
  };
  walk(load(page));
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
const rep = find("report", "Diagnostic report");
console.log(`report page | Stability ${rep.stability}: ${rep.stabilityText}`);
say("report", "Diagnostic report", /The report is intended for[^.]*\./, "report page");
say("cli", "`--report-exclude-env`", /When --report-exclude-env[^.]*\./, "--report-exclude-env");
console.log("--report-exclude-env | added " +
  JSON.stringify(find("cli", "`--report-exclude-env`").meta.added));
say("cli", "`--report-signal=signal`", /Default signal is \S+\./, "--report-signal");
say("cli", "`--report-on-fatalerror`", /Enables the report to be triggered on fatal errors \([^)]*\)[^.]*\./,
  "--report-on-fatalerror");
say("cli", "`--disable-sigusr1`", /Disable the ability[^.]*\./, "--disable-sigusr1");
console.log("--disable-sigusr1 | added " +
  JSON.stringify(find("cli", "`--disable-sigusr1`").meta.added));
say("cli", "`--inspect[=[host:]port]`", /Activate inspector on host:port\. Default is [\d.:]+\d/,
  "--inspect");
say("cli", "Warning: binding inspector to a public IP:port combination is insecure",
  /Binding the inspector to a public IP \(including 0\.0\.0\.0\)[^.]*\./, "inspector warning");
const proc = clean(JSON.stringify(load("process")).replace(/\\n/g, " ")
  .replace(/\\"/g, "\""));
const sig = /\x27SIGUSR1\x27 is reserved by Node\.js[^.]*\.[^.]*\./.exec(proc);
if (sig === null) throw new Error("no SIGUSR1 sentence");
console.log(wrap("process signal events | " + sig[0]));
' >> $out/diagnostics-docs-output.txt 2>&1
cp $out/diagnostics-docs-output.txt $out/diagnostics-docs-output-run1.txt
rm -rf "$dir"
leftovers=$out/diagnostics-leftovers-output.txt
{ echo "\$ pgrep -f '^[^ ]*node .*examples/4.10/'"
  echo "\$ find . -name '*.heapsnapshot' -o -name 'report.*.json'"; } > $leftovers
{ pgrep -f '^[^ ]*node .*examples/4.10/' || echo "no process left"
  find . -name node_modules -prune -o \( -name '*.heapsnapshot' -o -name 'report.*.json' \) \
    -print | grep . || echo "no .heapsnapshot or report file in the repository"
  ls "$dir" 2>/dev/null || echo "removed"; } >> $leftovers
cp $leftovers $out/diagnostics-leftovers-output-run1.txt
