#!/usr/bin/env bash
# file: examples/4.7/probe-docs.sh
# Re-reads the docs entries that Chapter 4.7's version boxes and docs quotes cite, from
# the official JSON pages of the v26.x docs (nodejs.org/docs/latest-v26.x/api). It
# prints each entry's `added`, `changes`, stability and default, and a few sentences.
# Needs network access. Run from the repository root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
for page in http stream globals cli diagnostics_channel test; do
  timeout 60 curl -sS -m 50 -o "$dir/$page.json" \
    "https://nodejs.org/docs/latest-v26.x/api/$page.json" || exit 1
done
echo '$ bash examples/4.7/probe-docs.sh'
echo '(stability is printed only for an entry that has its own stability field)'
DIR="$dir" timeout 60 node -e '
const fs = require("node:fs");
const strip = (h) => (h ?? "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
const wrap = (text, indent) => {
  const out = [];
  let line = "";
  for (const word of text.split(" ")) {
    if ((line + " " + word).length > 86) { out.push(line); line = indent + word; }
    else line = line === "" ? word : line + " " + word;
  }
  return [...out, line].join("\n");
};
// entry key: the names from the page root, joined with ">" (printed in the first column)
const index = {};
const walk = (page, node, trail, stab) => {
  if (!node || typeof node !== "object") return;
  const own = (node.name ?? node.textRaw ?? "").replace(/`/g, "");
  const here = own ? [...trail, own] : trail;
  const st = node.stability ?? stab;
  if (own) index[page + ":" + here.join(">")] = { node, st, own: node.stability };
  for (const key of Object.keys(node)) {
    if (Array.isArray(node[key])) node[key].forEach((c) => walk(page, c, here, st));
  }
};
for (const page of ["http", "stream", "globals", "cli", "diagnostics_channel", "test"]) {
  const file = process.env.DIR + "/" + page + ".json";
  walk(page, JSON.parse(fs.readFileSync(file, "utf8")), [], undefined);
}
const facts = ({ node, own }) => {
  const parts = [];
  if (node.meta?.added) parts.push("added " + node.meta.added.join(", "));
  for (const c of node.meta?.changes ?? []) {
    parts.push("changed " + [c.version].flat().join(", ") + ": " + c.description);
  }
  if (node.default !== undefined) parts.push("default " + node.default);
  if (own !== undefined) parts.push("stability " + own);
  return parts.join(" | ");
};
const show = (label, key) => {
  const entry = index[key];
  if (entry === undefined) throw new Error("no entry " + key);
  console.log(wrap(label + " | " + facts(entry), "    "));
  return entry;
};
const quote = (entry, pattern) => {
  const desc = strip(entry.node.desc);
  const text = desc.replace(" If the server receives", ". If the server receives");
  const sentence = text.split(/(?<=\.)\s+/).find((s) => pattern.test(s));
  if (sentence === undefined) throw new Error("no sentence " + pattern);
  console.log(wrap("  quote: " + sentence, "    "));
};
const server = "http:http>http.Server>";
const opt = "http:http>createServer>options>";
show("createServer option keepAliveTimeout", opt + "keepAliveTimeout");
show("Server.keepAliveTimeout", server + "keepAliveTimeout");
quote(index[server + "keepAliveTimeout"], /socketTimeout/);
quote(index[server + "keepAliveTimeout"], /^The number of milliseconds/);
const buffer = show("Server.keepAliveTimeoutBuffer", server + "keepAliveTimeoutBuffer");
quote(buffer, /reduce connection reset/);
const headers = show("Server.headersTimeout", server + "headersTimeout");
quote(headers, /408/);
const request = show("Server.requestTimeout", server + "requestTimeout");
quote(request, /408/);
const interval = show("createServer option connectionsCheckingInterval",
  opt + "connectionsCheckingInterval");
quote(interval, /interval/);
show("Server.close()", server + "close");
show("Server.closeIdleConnections()", server + "closeIdleConnections");
show("Server.closeAllConnections()", server + "closeAllConnections");
show("http.globalAgent", "http:http>globalAgent");
show("IncomingMessage.signal", "http:http>http.IncomingMessage>signal");
show("readable.iterator()",
  "stream:stream>API for stream consumers>readable_streams>stream.Readable>iterator");
show("fetch()", "globals:Global objects>fetch");
show("AbortSignal.any()", "globals:Global objects>AbortSignal>any");
show("--no-async-context-frame", "cli:Command-line API>options>--no-async-context-frame");
show("--use-env-proxy", "cli:Command-line API>options>--use-env-proxy");
const after = show("TestContext.after()", "test:test_runner>TestContext>after");
quote(after, /registers a hook/);
show("diagnostics_channel http group",
  "diagnostics_channel:diagnostics_channel>public_api>built-in_channels>http");
'
