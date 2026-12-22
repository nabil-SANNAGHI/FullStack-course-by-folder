#!/usr/bin/env bash
# file: examples/4.8/probe-docs.sh
# Re-reads the docs entries that Chapter 4.8 cites, from the official JSON pages of
# the v26.x docs (nodejs.org/docs/latest-v26.x/api). Prints each entry's `added`,
# `changes` and its own stability value, then the sentences the text quotes (from the
# first word of each, a fixed length) and the exit code 7 row. Needs network access.
# Run from the repository root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
for page in cli process util errors console; do
  timeout 60 curl -sS -m 50 -o "$dir/$page.json" \
    "https://nodejs.org/docs/latest-v26.x/api/$page.json" || exit 1
done
echo '$ bash examples/4.8/probe-docs.sh'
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
  for (const c of meta.changes ?? []) {
    parts.push("changed " + [c.version].flat().join(", ") + ": " + c.description);
  }
  if (stability !== undefined) parts.push("stability " + stability + " " + stabilityText);
  console.log(wrap(label + " | " + parts.join(" | ")));
};
const cli = ">Command-line API>options>";
show("cli", cli + "`--env-file=file`", "--env-file");
show("cli", cli + "`--env-file-if-exists=file`", "--env-file-if-exists");
show("process", ">Process>loadEnvFile", "process.loadEnvFile");
show("util", ">util>parseEnv", "util.parseEnv");
show("process", ">Process>env", "process.env");
show("process", ">Process>addUncaughtExceptionCaptureCallback",
  "process.addUncaughtExceptionCaptureCallback");
show("cli", cli + "`--process-timeout=duration`", "--process-timeout");
show("util", ">util>styleText", "util.styleText");
show("process", ">Process>process_events>uncaughtException",
  "'"'"'uncaughtException'"'"' event");
show("cli", cli + "`--unhandled-rejections=mode`", "--unhandled-rejections");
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
quote("process", /not safe to resume normal operation after .uncaughtException./,
  "uncaughtException");
quote("process", /the .warning. event will still be emitted by the process object\./,
  "--no-warnings");
quote("process", /Listener functions must only perform.*?the timeout will never occur/,
  "exit event");
quote("process",
  /7 Internal Exception Handler Run-Time Failure.*?handler throws an error\./,
  "exit code 7");
quote("process", /even if there are still asynchronous.*?process\.stderr/,
  "process.exit");
quote("process", /Files: synchronous on Windows and POSIX.*?asynchronous on POSIX/,
  "process I/O");
quote("process",
  /Synchronous writes block the event loop until the write has completed\./,
  "process I/O");
quote("console", /Prints to stderr with newline\./, "console.error");
quote("console", /neither consistently synchronous.*?other Node\.js streams\./,
  "console");
const operational = (text("errors").match(/operational/gi) ?? []).length;
const programmer = (text("errors").match(/programmer/gi) ?? []).length;
console.log("errors page: operational " + operational + ", programmer " + programmer);
'
