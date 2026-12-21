#!/usr/bin/env bash
# file: examples/4.6/probe-stability.sh
# Section 4.6.16: re-reads the Stability notes of quiz item 9 from the official JSON
# docs (nodejs.org/api, the current release's pages). Run from the repository root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
dir=$(mktemp -d)
for page in async_context async_hooks; do
  timeout 60 curl -sS -m 50 -o "$dir/$page.json" "https://nodejs.org/api/$page.json"
done
DIR="$dir" node -e '
const fs = require("node:fs");
const want = /^`asyncLocalStorage\.(enterWith|run|bind|snapshot)|^Async hooks$/;
const walk = (node, page) => {
  if (want.test(node.textRaw ?? "") && node.type !== "text") {
    console.log(page, "|", node.textRaw, "| stability", node.stability ?? "none",
      node.stabilityText ? "(" + node.stabilityText.slice(0, 20) + ")" : "");
  }
  for (const key of ["modules", "classes", "methods", "properties"]) {
    for (const child of node[key] ?? []) walk(child, page);
  }
};
for (const page of ["async_context", "async_hooks"]) {
  walk(JSON.parse(fs.readFileSync(process.env.DIR + "/" + page + ".json", "utf8")), page);
}
'
rm -rf "$dir"
