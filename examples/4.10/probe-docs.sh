#!/usr/bin/env bash
# file: examples/4.10/probe-docs.sh
# Re-reads the docs entries that Chapter 4.10 cites for versions and stability, from
# the official JSON pages of the v26.x docs (nodejs.org/docs/latest-v26.x/api). Prints
# each entry's `added`, `changes` and its own stability value. Needs network access.
# Run from the repository root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
for page in v8 inspector cli perf_hooks process report; do
  timeout 60 curl -sS -m 50 -o "$dir/$page.json" \
    "https://nodejs.org/docs/latest-v26.x/api/$page.json" || exit 1
done
echo '$ bash examples/4.10/probe-docs.sh'
DIR="$dir" timeout 60 node -e '
const fs = require("node:fs");
const walk = (node, trail, out) => {
  if (!node || typeof node !== "object") return;
  const here = [...trail, node.name ?? node.textRaw ?? ""];
  out.push([here.join(">"), node]);
  for (const key of Object.keys(node)) {
    if (Array.isArray(node[key])) node[key].forEach((c) => walk(c, here, out));
  }
};
const wrap = (text) => {
  const out = [];
  let line = "";
  for (const word of text.split(" ")) {
    if ((line + " " + word).length > 86) { out.push(line); line = "    " + word; }
    else line = line === "" ? word : line + " " + word;
  }
  return [...out, line].join("\n");
};
const show = (page, path, label) => {
  const out = [];
  walk(JSON.parse(fs.readFileSync(process.env.DIR + "/" + page + ".json", "utf8")),
    [], out);
  const hit = out.find(([key]) => key === path);
  if (hit === undefined) throw new Error("no entry " + path);
  const { meta = {}, stability, stabilityText } = hit[1];
  const parts = [];
  if (meta.added) parts.push("added " + meta.added.join(", "));
  for (const c of meta.changes ?? []) {
    parts.push("changed " + [c.version].flat().join(", ") + ": " + c.description);
  }
  if (stability !== undefined) parts.push("stability " + stability + " " + stabilityText);
  console.log(wrap(label + " | " + parts.join(" | ")));
};
const v8 = ">v8>";
show("v8", v8 + "startCpuProfile", "v8.startCpuProfile");
show("v8", v8 + "startHeapProfile", "v8.startHeapProfile");
show("v8", v8 + "setHeapProfileNearHeapLimit", "v8.setHeapProfileNearHeapLimit");
show("v8", v8 + "setHeapSnapshotNearHeapLimit", "v8.setHeapSnapshotNearHeapLimit");
show("v8", v8 + "queryObjects", "v8.queryObjects");
show("v8", v8 + "v8.GCProfiler", "v8.GCProfiler");
show("inspector", ">inspector", "inspector (module)");
show("inspector", ">inspector>promises_api", "inspector Promises API");
const cli = ">Command-line API>options>";
show("cli", cli + "`--heapsnapshot-near-heap-limit=max_count`",
  "--heapsnapshot-near-heap-limit");
show("cli", cli + "`--heapsnapshot-signal=signal`", "--heapsnapshot-signal");
show("cli", cli + "`--report-exclude-env`", "--report-exclude-env");
show("cli", cli + "`--disable-sigusr1`", "--disable-sigusr1");
show("cli", cli + "`--process-timeout=duration`", "--process-timeout");
show("cli", cli + "`--report-on-process-timeout`", "--report-on-process-timeout");
show("cli", cli + "`--max-old-space-size-percentage=percentage`",
  "--max-old-space-size-percentage");
show("perf_hooks", ">performance_measurement_apis>performance>timerify",
  "performance.timerify");
show("process", ">Process>getActiveResourcesInfo", "process.getActiveResourcesInfo()");
show("process", ">Process>availableMemory", "process.availableMemory()");
show("report", ">Diagnostic report", "Diagnostic report");
'
