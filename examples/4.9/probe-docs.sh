#!/usr/bin/env bash
# file: examples/4.9/probe-docs.sh
# Re-reads the docs entries that Chapter 4.9 cites, from the official JSON pages of
# the v26.x docs (nodejs.org/docs/latest-v26.x/api). Prints each entry's `added`,
# `changes`, `deprecated` and its own stability value, then the sentences the text
# quotes. Needs network access. Run from the repository root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
for page in child_process cluster os deprecations esm; do
  timeout 60 curl -sS -m 50 -o "$dir/$page.json" \
    "https://nodejs.org/docs/latest-v26.x/api/$page.json" || exit 1
done
echo '$ bash examples/4.9/probe-docs.sh'
DIR="$dir" timeout 60 node -e '
const fs = require("node:fs");
const walk = (node, trail, out) => {
  if (!node || typeof node !== "object") return;
  const own = node.name ?? node.textRaw ?? "";
  const here = [...trail, own];
  out.push([here.join(">"), node]);
  for (const key of Object.keys(node)) {
    if (Array.isArray(node[key])) node[key].forEach((c) => walk(c, here, out));
  }
};
const load = (page) => {
  const out = [];
  const file = process.env.DIR + "/" + page + ".json";
  walk(JSON.parse(fs.readFileSync(file, "utf8")), [], out);
  return out;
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
  const hit = load(page).find(([key]) => key === path);
  if (hit === undefined) throw new Error("no entry " + path);
  const { meta = {}, stability, stabilityText } = hit[1];
  const parts = [];
  if (meta.added) parts.push("added " + meta.added.join(", "));
  if (meta.deprecated) parts.push("deprecated " + meta.deprecated.join(", "));
  for (const c of meta.changes ?? []) {
    parts.push("changed " + [c.version].flat().join(", ") + ": " + c.description);
  }
  if (stability !== undefined) parts.push("stability " + stability + " " + stabilityText);
  console.log(wrap(label + " | " + parts.join(" | ")));
};
const cp = ">child_process>";
show("child_process", ">child_process", "child_process (module)");
show("cluster", ">cluster", "cluster (module)");
show("os", ">os", "os (module)");
show("child_process", cp + "asynchronous_process_creation>spawn", "spawn");
show("child_process", cp + "asynchronous_process_creation>exec", "exec");
show("child_process", cp + "asynchronous_process_creation>execFile", "execFile");
show("child_process", cp + "asynchronous_process_creation>fork", "fork");
show("child_process", cp + "advanced_serialization", "advanced serialization");
show("child_process", cp + "ChildProcess>spawn", "subprocess spawn event");
show("child_process", cp + "ChildProcess>timedOut", "subprocess.timedOut");
show("child_process", cp + "ChildProcess>[Symbol.dispose]",
  "subprocess[Symbol.dispose]");
show("cluster", ">cluster>isMaster", "cluster.isMaster");
show("cluster", ">cluster>isPrimary", "cluster.isPrimary");
show("cluster", ">cluster>setupMaster", "cluster.setupMaster");
show("cluster", ">cluster>setupPrimary", "cluster.setupPrimary");
show("cluster", ">cluster>schedulingPolicy", "cluster.schedulingPolicy");
show("os", ">os>availableParallelism", "os.availableParallelism()");
show("esm", ">meta>main", "import.meta.main");
const dep = ">Deprecated APIs>list_of_deprecated_apis>";
for (const [key] of load("deprecations")) {
  if (key.startsWith(dep + "dep0190") || key.startsWith(dep + "dep0209")) {
    show("deprecations", key, "DEP" + key.slice(dep.length + 3, dep.length + 7));
  }
}
const text = (page) => load(page).map(([, node]) => node.desc ?? "").join(" ")
  .replace(/<[^>]+>/g, " ").replace(/&#x27;|&apos;/g, "'"'"'").replace(/&quot;/g, "\"")
  .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#x60;/g, "`")
  .replace(/\s+/g, " ");
const quote = (page, pattern, label) => {
  const hit = pattern.exec(text(page));
  if (hit === null) throw new Error("no text " + pattern);
  console.log(wrap(label + " | " + hit[0]));
};
console.log("-- quoted sentences (text of the page, tags removed)");
quote("child_process", /Never pass unsanitized user input to this function\./, "exec");
quote("child_process", /On Linux, child processes of child processes will not be[^.]*/,
  "kill");
quote("child_process", /error\.timedOut will be true if the process was killed[^.]*\./,
  "execFile timedOut");
quote("child_process", /The subprocess\.timedOut property indicates whether the timeout/,
  "timedOut");
quote("cluster", /Node\.js does not provide routing logic/, "cluster routing");
quote("cluster",
  /The first one \(and the default one on all platforms except Windows\) is the round/,
  "scheduling policy");
quote("os",
  /Returns an estimate of the default amount of parallelism a program should use\./,
  "availableParallelism");
'
