#!/usr/bin/env bash
# file: examples/4.6/probe-stability.sh
# Section 4.6.16: re-reads the Stability notes of quiz item 9 from the official JSON
# docs (nodejs.org/api, the current release's pages). Needs network access.
# Run from the repository root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
dir=$(mktemp -d)
for page in async_context async_hooks; do
  timeout 60 curl -sS -m 50 -o "$dir/$page.json" "https://nodejs.org/api/$page.json"
done
DIR="$dir" node -e '
const fs = require("node:fs");
const want = new RegExp(
  "^`asyncLocalStorage\\.(enterWith|run)|^Async hooks$|" +
  "^Static method: `AsyncLocalStorage\\.(bind|snapshot)");
const walk = (node, page) => {
  if (want.test(node.textRaw ?? "") && node.type !== "text") {
    const stable = (node.meta?.changes ?? []).filter((c) =>
      /stable/i.test(c.description)).map((c) => [c.version].flat().join(", "));
    const level = "stability " + (node.stability ?? "none");
    const text = node.stabilityText ? "(" + node.stabilityText.slice(0, 20) + ")" : "";
    const note = stable.length > 0 ? "| stable in " + stable.join(", ") : "";
    const name = node.textRaw.replace("Static method: ", "");
    console.log([name, "|", level, text, note].filter(Boolean).join(" "));
  }
  const kinds = ["modules", "classes", "methods", "classMethods", "properties"];
  for (const key of kinds) {
    for (const child of node[key] ?? []) walk(child, page);
  }
};
for (const page of ["async_context", "async_hooks"]) {
  walk(JSON.parse(fs.readFileSync(process.env.DIR + "/" + page + ".json", "utf8")), page);
}
'
rm -rf "$dir"
