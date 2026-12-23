#!/usr/bin/env bash
# file: examples/4.11/probe-memory-docs.sh
# WARNING: this script overwrites the saved output files of its example (and their
# -run1 twins) in examples/4.11; run it to re-save them, then read `git diff`.
# Quotes the docs sentences that Section 4.11.8 cites, from the official JSON pages of
# the v26.x docs (nodejs.org/docs/latest-v26.x/api): process.constrainedMemory(),
# process.availableMemory(), --max-old-space-size-percentage and its NODE_OPTIONS
# entry, and cluster.setupPrimary(). Needs network access. Run from the repository root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
for page in process cli cluster; do
  timeout 60 curl -sS -m 50 -o "$dir/$page.json" \
    "https://nodejs.org/docs/latest-v26.x/api/$page.json" || exit 1
done
echo '$ bash examples/4.11/probe-memory-docs.sh'
DIR="$dir" timeout 60 node -e '
const fs = require("node:fs");
const clean = (s) => s.replace(/<[^>]+>/g, "").replace(/&#x27;/g, "\x27")
  .replace(/&#x3C;/g, "<").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
  .replace(/&#x60;/g, "`").replace(/\s+/g, " ");
const wrap = (line) => {
  const out = [];
  let cur = "";
  for (const word of line.split(" ")) {
    if ((cur + " " + word).length > 86) { out.push(cur); cur = "    " + word; }
    else cur = cur === "" ? word : cur + " " + word;
  }
  return [...out, cur].join("\n");
};
const all = (node, out = []) => {
  if (!node || typeof node !== "object") return out;
  out.push(node);
  for (const key of Object.keys(node)) {
    if (Array.isArray(node[key])) node[key].forEach((c) => all(c, out));
  }
  return out;
};
const load = (page) => all(JSON.parse(fs.readFileSync(process.env.DIR + `/${page}.json`, "utf8")));
const entry = (nodes, name) => nodes.find((n) => n.name === name && n.type !== "event");
const say = (label, text, from, to) => {
  const t = clean(text);
  const start = t.indexOf(from);
  const end = t.indexOf(to, start);
  if (start < 0 || end < 0) throw new Error("no text: " + from);
  console.log(wrap(`${label} | ${t.slice(start, end + to.length)}`));
};
const proc = load("process");
const constrained = entry(proc, "constrainedMemory");
say("constrainedMemory", constrained.desc, "Gets the amount", "is returned.");
say("availableMemory", entry(proc, "availableMemory").desc, "Gets the amount", "(in bytes).");
const cli = load("cli");
const pct = cli.find((n) => n.name === "`--max-old-space-size-percentage=percentage`");
console.log("--max-old-space-size-percentage meta: " + JSON.stringify(pct.meta ?? {}));
say("percentage", pct.desc, "Sets the maximum", "to the V8 heap.");
const list = cli.find((n) => (n.desc ?? "").includes("<code>--max-http-header-size</code></li>"));
for (const flag of ["--max-old-space-size-percentage", "--max-old-space-size"]) {
  console.log(`NODE_OPTIONS list has ${flag}: ` +
    list.desc.includes(`<code>${flag}</code>`));
}
say("max-old-space-size", cli.find((n) => (n.name ?? "").startsWith(
  "`--max-old-space-size=size`")).desc, "Sets the max", "swapping.");
const exec = load("cluster").find((n) => n.name === "execArgv");
console.log(wrap("cluster.settings.execArgv | " + clean(exec.textRaw)));
'
