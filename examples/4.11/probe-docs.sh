#!/usr/bin/env bash
# file: examples/4.11/probe-docs.sh
# WARNING: this script overwrites the saved output files of its example (and their
# -run1 twins) in examples/4.11; run it to re-save them, then read `git diff`.
# Re-reads the docs entries that Chapter 4.11 cites for versions and stability, from
# the official JSON pages of the v26.x docs (nodejs.org/docs/latest-v26.x/api). Prints
# each entry's `added`, `changes` and its own stability value. Needs network access.
# Run from the repository root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
for page in process http cli cluster os; do
  timeout 60 curl -sS -m 50 -o "$dir/$page.json" \
    "https://nodejs.org/docs/latest-v26.x/api/$page.json" || exit 1
done
echo '$ bash examples/4.11/probe-docs.sh'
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
  // an event and a method can share a name: prefer the method or property
  const found = out.filter(([key]) => key === path);
  const hit = found.find(([, n]) => n.type !== "event") ?? found[0];
  if (hit === undefined) throw new Error("no entry " + path);
  const { meta = {}, stability, stabilityText } = hit[1];
  const parts = [];
  if (meta.added) parts.push("added " + meta.added.join(", "));
  for (const c of meta.changes ?? []) {
    parts.push("changed " + [c.version].flat().join(", ") + ": " + c.description);
  }
  if (stability !== undefined) parts.push("stability " + stability + " " + stabilityText);
  console.log(wrap(label + " | " +
    (parts.length > 0 ? parts.join(" | ") : "no version or stability data")));
};
const proc = ">Process>";
show("process", proc + "process_events>Signal events", "process Signal events");
show("process", proc + "exit_codes", "process Exit codes");
show("process", proc + "exit", "process.exit()");
show("process", proc + "exitCode", "process.exitCode");
show("process", proc + "kill", "process.kill()");
show("process", proc + "constrainedMemory", "process.constrainedMemory()");
show("process", proc + "availableMemory", "process.availableMemory()");
const server = ">http>http.Server>";
show("http", server + "close", "server.close()");
show("http", server + "closeIdleConnections", "server.closeIdleConnections()");
show("http", server + "closeAllConnections", "server.closeAllConnections()");
show("http", server + "keepAliveTimeout", "server.keepAliveTimeout");
show("http", server + "requestTimeout", "server.requestTimeout");
const cli = ">Command-line API>options>";
show("cli", cli + "`--max-old-space-size-percentage=percentage`",
  "--max-old-space-size-percentage");
show("cli", cli + "`--disable-sigusr1`", "--disable-sigusr1");
show("cli", cli + "`--process-timeout=duration`", "--process-timeout");
show("cli", cli + "`--watch-kill-signal`", "--watch-kill-signal");
show("cluster", ">cluster>Worker>disconnect", "worker.disconnect()");
show("cluster", ">cluster>Worker>exitedAfterDisconnect", "worker.exitedAfterDisconnect");
show("cluster", ">cluster>Worker>kill", "worker.kill()");
show("cluster", ">cluster>disconnect", "cluster.disconnect()");
show("os", ">os>totalmem", "os.totalmem()");
show("os", ">os>freemem", "os.freemem()");
'
