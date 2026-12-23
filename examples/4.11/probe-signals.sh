#!/usr/bin/env bash
# file: examples/4.11/probe-signals.sh
# WARNING: this script overwrites the saved output files of its example (and their
# -run1 twins) in examples/4.11; run it to re-save them, then read `git diff`.
# Runs the 4.11.2 examples twice and quotes the docs sentences from the v26.x JSON
# pages. Outputs are diffed (nothing varies). Checks that no example process is left
# and that the temp folder is removed. Needs network access for the docs. Run from the
# repository root.
source /opt/nvm/nvm.sh >/dev/null && nvm use 26 >/dev/null
out=examples/4.11
dir=$(mktemp -d)
for page in process cli; do
  timeout 60 curl -sS -m 50 -o "$dir/$page.json" \
    "https://nodejs.org/docs/latest-v26.x/api/$page.json" || exit 1
done
for r in "" "-run1"; do
  { echo "\$ node examples/4.11/signal-spawn.mts"
    timeout 60 node $out/signal-spawn.mts 2>&1
  } > $out/signal-spawn-output$r.txt
  timeout 60 bash $out/signal-exit.sh > $out/signal-exit-output$r.txt 2>&1
  { echo "\$ node examples/4.11/signal-context.mts"
    timeout 30 node $out/signal-context.mts 2>&1
  } > $out/signal-context-output$r.txt
done
echo '$ bash examples/4.11/probe-signals.sh (docs sentences)' > $out/signal-docs-output.txt
DIR="$dir" timeout 60 node -e '
const fs = require("node:fs");
const text = (page) => {
  const parts = [];
  const walk = (node) => {
    if (!node || typeof node !== "object") return;
    if (typeof node.desc === "string") parts.push(node.desc);
    for (const key of Object.keys(node)) {
      if (Array.isArray(node[key])) node[key].forEach(walk);
    }
  };
  walk(JSON.parse(fs.readFileSync(process.env.DIR + "/" + page + ".json", "utf8")));
  return parts.join(" ").replace(/<[^>]+>/g, "").replace(/&#x27;/g, "\x27")
    .replace(/&#x3C;/g, "<").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&#x60;/g, "`").replace(/\s+/g, " ");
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
const quote = (page, from, to, label) => {
  const t = text(page);
  const start = t.indexOf(from);
  const end = t.indexOf(to, start);
  if (start < 0 || end < 0) throw new Error("no text " + from);
  console.log(wrap(label + " | " + t.slice(start, end + to.length)));
};
quote("process", "\x27SIGTERM\x27 and \x27SIGINT\x27 have default handlers",
  "its default behavior will be removed.", "process");
quote("process", "Signal events are emitted asynchronously",
  "otherwise empty.", "process");
quote("process", "\x27SIGKILL\x27 cannot have a listener installed",
  "on all platforms.", "process");
quote("process", "Signals are not available on Worker threads.",
  "Worker threads.", "process");
quote("process", "If Node.js receives a fatal signal such as SIGKILL",
  "plus the value of the signal code.", "process");
quote("cli", "Process timed out after 5s", "Exiting with code 124.", "cli");
' >> $out/signal-docs-output.txt
rm -rf "$dir"
{ echo "leftover example processes:"
  pgrep -f '^[^ ]*node .*examples/4.11/' || echo "none"
  ls "$dir" 2>/dev/null || echo "removed"
} > $out/signal-clean-output.txt
