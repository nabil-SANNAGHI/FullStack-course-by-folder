// file: examples/4.8/check-blocks.mjs
// Checks every fenced block of Chapter 4.8's section files against the repository:
//   - a code block titled `// file: <path>` (or `# file: <path>`, on the second line
//     after a `#!` line) equals that file;
//   - a block titled `// excerpt: <path> (...)` has each line in the file, in order;
//   - every line of a `text` block is a line of some saved file (examples/4.8,
//     acme-orders, course), except the `$ grep -E ...` command lines that
//     build-key.mjs generates;
//   - no code line is longer than 90 characters.
// Sections 4.8.1 to 4.8.4 are hand-written (no template, no builder); this script is
// their check, and it also covers the generated ones. Run it after any edit to a
// section, an example or an output file. Exit code 1 when a block differs.
// Usage (repository root): node examples/4.8/check-blocks.mjs
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const dir = "book/04-nodejs";
const skip = new Set(["node_modules", ".git", "dist", ".next"]);
const saved = new Set();
function collect(path) {
  for (const name of readdirSync(path)) {
    if (skip.has(name)) continue;
    const full = join(path, name);
    if (statSync(full).isDirectory()) collect(full);
    else if (/\.(txt|mts|ts|sh|md|json|mjs|env)$/.test(name)) {
      for (const line of readFileSync(full, "utf8").split("\n")) saved.add(line);
    }
  }
}
for (const root of ["examples/4.8", "acme-orders", "course"]) collect(root);

let problems = 0;
const report = (message) => {
  problems++;
  console.log(message);
};
let sections = 0, codeBlocks = 0, textBlocks = 0, textLines = 0;

for (const name of readdirSync(dir).filter((f) => f.startsWith("4.8.")).sort()) {
  sections++;
  const lines = readFileSync(join(dir, name), "utf8").split("\n");
  for (let i = 0; i < lines.length; i++) {
    const fence = /^```(\S*)/.exec(lines[i]);
    if (!fence) continue;
    const start = i + 1;
    let end = start;
    while (!lines[end].startsWith("```")) end++;
    const body = lines.slice(start, end);
    i = end;
    const at = `${name}:${start + 1}`;
    if (fence[1] === "text") {
      textBlocks++;
      for (const [k, line] of body.entries()) {
        textLines++;
        if (line.trim() === "" || line.startsWith("$ grep -E")) continue;
        if (!saved.has(line)) report(`${at}+${k}: text line in no saved file: ${line}`);
      }
      continue;
    }
    codeBlocks++;
    const first = body[0]?.startsWith("#!") ? body[1] ?? "" : body[0] ?? "";
    const title = /^\/\/ (file|excerpt): (\S+)/.exec(first) ??
      /^# (file): (\S+)/.exec(first);
    if (!title) {
      report(`${at}: [${fence[1]}] no file or excerpt title: ${first.slice(0, 50)}`);
      continue;
    }
    const [, kind, path] = title;
    if (!existsSync(path)) {
      report(`${at}: missing file ${path}`);
      continue;
    }
    const fileLines = readFileSync(path, "utf8").replace(/\n$/, "").split("\n");
    if (kind === "file") {
      if (fileLines.join("\n") !== body.join("\n")) report(`${at}: differs from ${path}`);
    } else {
      let position = 0;
      for (const line of body.slice(1)) {
        if (line === "// (lines left out)") continue;
        const found = fileLines.indexOf(line, position);
        if (found < 0) report(`${at}: excerpt line not in file order: ${line}`);
        else position = found + 1;
      }
    }
    const long = body.filter((line) => line.length > 90).length;
    if (long > 0) report(`${at}: ${long} code lines over 90 characters`);
  }
}
console.log(`${sections} sections, ${codeBlocks} code blocks, ${textBlocks} text blocks,`,
  `${textLines} text lines; ${problems} problems`);
process.exitCode = problems > 0 ? 1 : 0;
