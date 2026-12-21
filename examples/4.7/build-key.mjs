// file: examples/4.7/build-key.mjs
// Builds Section 4.7.16 from examples/4.7/key-template.md: every printed solution and
// every output block is copied from a saved file, so the book equals the files.
// Usage (repository root): node examples/4.7/build-key.mjs
// Directives (one per line in the template):
//   @@code <lang> <path>@@          the whole file
//   @@text <path>@@                 the whole saved output
//   @@slice <path> <name>@@         one check's lines of solutions-output.txt
//   @@evidence@@ ... @@end@@        lines "path :: regex": a `$ grep -E` block for each
import { readFileSync, writeFileSync } from "node:fs";

const read = (path) => readFileSync(path, "utf8").replace(/\n$/, "");
const fence = (lang, body) => `\`\`\`${lang}\n${body}\n\`\`\``;

function slice(path, name) {
  const lines = read(path).split("\n");
  const start = lines.findIndex((l) => l.startsWith(`$ node `) && l.includes(`/ex-${name}/`));
  const end = lines.indexOf("exit 0", start);
  if (start < 0 || end < 0) throw new Error(`no slice for ${name}`);
  return lines.slice(start, end + 1).join("\n");
}

function evidence(rows) {
  const parts = rows.map((row) => {
    const [path, pattern] = row.split(" :: ");
    const re = new RegExp(pattern);
    const hits = read(path).split("\n").filter((l) => re.test(l));
    if (hits.length === 0) throw new Error(`no match: ${row}`);
    return [`$ grep -E '${pattern}' ${path}`, ...hits].join("\n");
  });
  return fence("text", parts.join("\n"));
}

const out = [];
const rows = readFileSync("examples/4.7/key-template.md", "utf8").split("\n");
for (let i = 0; i < rows.length; i++) {
  const line = rows[i];
  let m;
  if ((m = /^@@code (\S+) (\S+)@@$/.exec(line))) out.push(fence(m[1], read(m[2])));
  else if ((m = /^@@text (\S+)@@$/.exec(line))) out.push(fence("text", read(m[1])));
  else if ((m = /^@@slice (\S+) (\S+)@@$/.exec(line))) {
    out.push(fence("text", slice(m[1], m[2])));
  } else if (line === "@@evidence@@") {
    const body = [];
    while (rows[++i] !== "@@end@@") body.push(rows[i]);
    out.push(evidence(body));
  } else out.push(line);
}
const text = out.join("\n");
for (const [n, l] of text.split("\n").entries()) {
  if (l.length > 90) throw new Error(`line ${n + 1} is ${l.length} characters: ${l}`);
}
writeFileSync("book/04-nodejs/4.7.16-summary-answer-key.md", text);
