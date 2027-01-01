// file: examples/5.10/check-blocks.mjs
// Checks every fenced block of Chapter 5.10's section files against the repository:
//   - a code block titled `// file: <path>` (or `# file: <path>`, on the second line
//     after a `#!` line) equals that file;
//   - a block titled `// excerpt: <path> (...)` has each line in the file, in order;
//   - every line of a `text` block is a line of some saved file (examples/5.10,
//     acme-orders, course), except the `$ grep -E ...` and `$ sed -n ...` command
//     lines that build-key.mjs generates; a template line with a {{range}} counts
//     with the range filled in (samples.mjs);
//   - no code line is longer than 90 characters;
//   - a text block that starts with a run-nest-example command has no `: error TS` or
//     `tsc exited` line (a compile error is not program output).
// All sixteen sections are generated from templates; this script checks the result
// independently of the builders. Run it after any edit to a section, an example or an
// output file. Exit code 1 when a block differs.
//   - in a closed chapter, a printed acme-orders file is the file as it was at the
//     chapter's last commit (or a chapter-state copy), not a later live state;
// Usage (repository root): node examples/5.10/check-blocks.mjs
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fill } from "./samples.mjs";

const dir = "book/05-express-nestjs";
// The last commit of this chapter, or null while the chapter is open. A closed section
// must not print an acme-orders file that a later chapter changed: the printed lines
// must be the file as it was at this commit, or a chapter-state copy (Chapter 5.5 F-1).
const closedAt = null;
const oldCache = new Map();
function atClose(path) {
  if (!oldCache.has(path)) {
    let text = null;
    try {
      text = execFileSync("git", ["show", `${closedAt}:${path}`],
        { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).replace(/\n$/, "");
    } catch { /* the file did not exist then */ }
    oldCache.set(path, text);
  }
  return oldCache.get(path);
}
const skip = new Set(["node_modules", ".git", "dist", ".next"]);
const saved = new Set();
function collect(path) {
  for (const name of readdirSync(path)) {
    if (skip.has(name)) continue;
    const full = join(path, name);
    if (statSync(full).isDirectory()) collect(full);
    else if (/\.(txt|mts|ts|sh|md|json|mjs|env)$/.test(name)) {
      for (const line of readFileSync(full, "utf8").split("\n")) {
        saved.add(line);
        // a {{name}} in a comment is not a token: ignore the failure
        try { saved.add(fill(line)); } catch { /* not a token */ }
      }
    }
  }
}
for (const root of ["examples/5.10", "acme-orders", "course"]) collect(root);

// Every saved state of a file that a later lab changed (trailing newline removed).
const states = new Set();
for (const chapter of ["examples/5.1/chapter-state", "examples/5.2/chapter-state",
  "examples/5.3/chapter-state", "examples/5.4/chapter-state",
  "examples/5.5/chapter-state", "examples/5.6/chapter-state",
  "examples/5.7/chapter-state", "examples/5.8/chapter-state",
  "examples/5.9/chapter-state", "examples/5.10/chapter-state"]) {
  if (!existsSync(chapter)) continue;
  for (const name of readdirSync(chapter)) {
    states.add(readFileSync(join(chapter, name), "utf8").replace(/\n$/, ""));
  }
}

let problems = 0;
const report = (message) => {
  problems++;
  console.log(message);
};
let sections = 0, codeBlocks = 0, textBlocks = 0, textLines = 0;

for (const name of readdirSync(dir).filter((f) => f.startsWith("5.10.")).sort()) {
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
    // A text block that opens with `# file: <path>` (an ignore file) is checked as code.
    if (fence[1] === "text" && !/^# file: /.test(body[0] ?? "")) {
      textBlocks++;
      // A printed run-nest-example run must not be a compile error (Chapter 5.4 B-1).
      if (/^\$ node scripts\/run-nest-example\.mjs /.test(body[0] ?? "") &&
          body.some((line) => line.includes(": error TS") || line.includes("tsc exited"))) {
        report(`${at}: a run-nest-example block prints a compile error`);
      }
      for (const [k, line] of body.entries()) {
        textLines++;
        if (line.trim() === "" || line.startsWith("$ grep -E") ||
            line.startsWith("$ sed -n")) continue;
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
      // A file that a later lab deleted: the earlier section prints its saved state.
      if (kind === "file" && states.has(body.join("\n"))) continue;
      report(`${at}: missing file ${path}`);
      continue;
    }
    const fileLines = readFileSync(path, "utf8").replace(/\n$/, "").split("\n");
    if (kind === "file") {
      // A later lab may change a file an earlier section printed: the earlier section
      // then prints a copy of the file's state at that lab, kept in a chapter-state
      // folder (the chapter-state folders of 5.1 to 5.10).
      const same = fileLines.join("\n") === body.join("\n") ||
        states.has(body.join("\n"));
      if (!same) report(`${at}: differs from ${path}`);
    } else {
      let position = 0;
      for (const line of body.slice(1)) {
        if (line === "// (lines left out)") continue;
        const found = fileLines.indexOf(line, position);
        if (found < 0) report(`${at}: excerpt line not in file order: ${line}`);
        else position = found + 1;
      }
    }
    if (closedAt && path.startsWith("acme-orders/")) {
      const old = atClose(path);
      const stale = old === null ? body.length > 0
        : kind === "file" ? old !== body.join("\n")
          : body.slice(1).some((line) => line !== "// (lines left out)" &&
            !old.split("\n").includes(line));
      if (stale && !states.has(body.join("\n"))) {
        report(`${at}: prints ${path} as it is now, not as it was at ${closedAt}`);
      }
    }
    const long = body.filter((line) => line.length > 90).length;
    if (long > 0) report(`${at}: ${long} code lines over 90 characters`);
  }
}
console.log(`${sections} sections, ${codeBlocks} code blocks, ${textBlocks} text blocks,`,
  `${textLines} text lines; ${problems} problems`);
process.exitCode = problems > 0 ? 1 : 0;
