// file: examples/5.2/mutate.mjs
// A mutant generator for the Lab A files (Section 5.2.11), copied from
// examples/5.1/mutate.mjs (Section 5.1.11) with another file list: it lexes each file and emits
// one mutant per place an operator class applies, in a fixed order, so the same source
// gives the same list. It never runs a test: probe-lab-a-mutants.sh does.
// The lexer and the operator classes are the ones of 5.1. The 5.2 addition: the classes
// string, return and statements swapped are left out by default (MUTATE_SKIP_CLASSES, a
// comma list, changes that): a string is a message or a code that lab-a-manual-mutants.mjs
// changes where it matters, and the other two repeat what a deletion already shows.
//   node mutate.mjs list <root>                  one JSON line per candidate
//   node mutate.mjs apply <root> <target> <id>   writes mutant <id> into <target>
// <root> is a tree holding the files; <target> is the scratch copy that is changed.
// `apply` prints "ok", or "noparse" when the mutated file is not valid TypeScript (the
// file is restored and the candidate is skipped, with that reason).
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";

// Lab A's files, which Lab B (Section 5.2.12) split and moved: the default list no longer
// matches the live tree. MUTATE_FILES (space separated) names another set; Lab B's
// probe-lab-b-mutants.sh sets it.
export const FILES = process.env.MUTATE_FILES?.split(" ") ?? [
  "api-express/src/errors/known-errors.mts",
  "api-express/src/errors/error-handler.mts",
  "api-express/src/validation/validate.mts",
  "api-express/src/validation/issues.mts",
  "api-express/src/orders/schemas.mts",
  "api-express/src/middleware/declared-length.mts",
  "api-express/src/orders/router.mts",
  "api-express/src/app.mts",
  "api-contract/store-fixture.mts",
];

const PUNCT = ["??=", "...", "===", "!==", "=>", ">=", "<=", "&&", "||", "??", "?.", "==",
  "!=", "++", "--"];
const KEYWORDS = new Set(["return", "await", "typeof", "void", "in", "of", "case",
  "else", "throw", "yield"]);
const NOT_STATEMENTS = new Set(["const", "let", "var", "return", "throw", "import",
  "export", "break", "continue", "type", "interface", "function", "if", "for", "while",
  "else", "case", "default", "try", "catch", "finally", "class", "async"]);

// Tokens: { t: kind, s: text, a: start, b: end }. Kinds: comment, string, template,
// number, word, punct. Whitespace is skipped.
export function lex(src) {
  const out = [];
  let i = 0;
  const push = (t, a, b) => out.push({ t, s: src.slice(a, b), a, b });
  while (i < src.length) {
    const c = src[i];
    if (/\s/.test(c)) { i++; continue; }
    if (src.startsWith("//", i)) {
      const e = src.indexOf("\n", i);
      const b = e < 0 ? src.length : e;
      push("comment", i, b); i = b; continue;
    }
    if (src.startsWith("/*", i)) {
      const b = src.indexOf("*/", i) + 2;
      push("comment", i, b); i = b; continue;
    }
    if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < src.length && src[j] !== c) j += src[j] === "\\" ? 2 : 1;
      push("string", i, j + 1); i = j + 1; continue;
    }
    if (c === "`") {
      let j = i + 1;
      let depth = 0;
      while (j < src.length && !(src[j] === "`" && depth === 0)) {
        if (src[j] === "\\") { j += 2; continue; }
        if (src.startsWith("${", j)) { depth++; j += 2; continue; }
        if (src[j] === "}" && depth > 0) depth--;
        if (src[j] === "`" && depth > 0) {   // a nested template: skip it whole
          j++;
          while (src[j] !== "`") j += src[j] === "\\" ? 2 : 1;
        }
        j++;
      }
      push("template", i, j + 1); i = j + 1; continue;
    }
    const num = /^\d[\d_]*(\.\d+)?/.exec(src.slice(i, i + 40));
    if (num) { push("number", i, i + num[0].length); i += num[0].length; continue; }
    const word = /^[A-Za-z_$][\w$]*/.exec(src.slice(i, i + 80));
    if (word) { push("word", i, i + word[0].length); i += word[0].length; continue; }
    const p = PUNCT.find((x) => src.startsWith(x, i));
    push("punct", i, i + (p ? p.length : 1));
    i += p ? p.length : 1;
  }
  return out;
}

const lineOf = (src, offset) => src.slice(0, offset).split("\n").length;

// Lines that are type positions (an interface body, a `type` alias): a mutant there has
// no runtime effect, so the candidate is listed as skipped.
function typeLines(src) {
  const lines = src.split("\n");
  const skip = new Set();
  let depth = 0;
  let inType = false;
  lines.forEach((line, i) => {
    const t = line.trim();
    if (depth === 0 && /^(export )?(interface|type) /.test(t)) {
      inType = true;
      depth = 0;
    }
    if (inType) {
      skip.add(i + 1);
      for (const ch of line) depth += ch === "{" ? 1 : ch === "}" ? -1 : 0;
      if (depth === 0 && (t.endsWith(";") || t.endsWith("}"))) inType = false;
    }
  });
  return skip;
}

export function candidates(file, src) {
  const toks = lex(src);
  const sig = toks.filter((x) => x.t !== "comment");
  const typed = typeLines(src);
  const lines = src.split("\n");
  const found = [];
  const add = (cls, a, b, to, extra = {}) => {
    const line = lineOf(src, a);
    const from = src.slice(a, b);
    const skip = typed.has(line) ? "type position: no runtime effect" : undefined;
    found.push({ file, line, cls, from, to, a, b, skip, ...extra });
  };
  const importLine = (line) => /^\s*(import|export .* from)\b/.test(lines[line - 1] ?? "");
  sig.forEach((k, i) => {
    const prev = sig[i - 1];
    const next = sig[i + 1];
    if (k.t === "punct") {
      const rel = { ">=": ">", ">": ">=", "<=": "<", "<": "<=" }[k.s];
      if (rel !== undefined) add("relational", k.a, k.b, rel);
      if (k.s === "===") add("equality", k.a, k.b, "!==");
      if (k.s === "!==") add("equality", k.a, k.b, "===");
      if (k.s === "&&") add("logical", k.a, k.b, "||");
      if (k.s === "||") add("logical", k.a, k.b, "&&");
      if (k.s === "??=") add("assignment", k.a, k.b, "=");
      if (k.s === "?.") add("optional chain", k.a, k.b, ".");
      const operand = prev !== undefined && (
        (["word", "number", "string", "template"].includes(prev.t)
          && !KEYWORDS.has(prev.s)) || prev.s === ")" || prev.s === "]");
      if (k.s === "!" && !operand) add("negation", k.a, k.b, "");
    }
    if (k.t === "word") {
      if (k.s === "true") add("boolean", k.a, k.b, "false");
      if (k.s === "false") add("boolean", k.a, k.b, "true");
      if (k.s === "await" && prev?.s !== "for") add("await", k.a, k.b + 1, "");
    }
    if (k.t === "number") {
      const n = Number(k.s.replaceAll("_", ""));
      add("number", k.a, k.b, String(n + 1));
      if (n >= 1) add("number", k.a, k.b, String(n - 1));
    }
    if (k.t === "string" && !importLine(lineOf(src, k.a))) {
      add("string", k.a, k.b, `${k.s.slice(0, -1)}X${k.s.at(-1)}`);
    }
    if (k.t === "word" && k.s === "if" && next?.s === "(") {
      let depth = 0;
      let j = i + 1;
      for (; j < sig.length; j++) {
        if (sig[j].s === "(") depth++;
        if (sig[j].s === ")" && --depth === 0) break;
      }
      const cond = sig.slice(i + 2, j);
      const a = cond[0].a;
      const b = cond.at(-1).b;
      add("condition", a, b, "true");
      add("condition", a, b, "false");
    }
    if (k.t === "word" && k.s === "return") {
      const end = sig.findIndex((x, j) => j > i && x.s === ";"
        && lineOf(src, x.a) === lineOf(src, k.a));
      if (end > i + 1) add("return", k.a, sig[end].a, "return");
    }
  });
  // Statement lines: a whole line, `expr;`, after a line that ends a statement or opens a
  // block. Deleted, or swapped with the next such line.
  const statement = (n) => {
    const text = lines[n - 1]?.trim() ?? "";
    if (!text.endsWith(";") || text.startsWith("//")) return false;
    const first = /^[A-Za-z_$][\w$]*/.exec(text)?.[0];
    if (first !== undefined && NOT_STATEMENTS.has(first)) return false;
    if (/^[)\]}]/.test(text)) return false;
    const opens = [...text].filter((ch) => "([{".includes(ch)).length;
    const closes = [...text].filter((ch) => ")]}".includes(ch)).length;
    const before = lines[n - 2]?.trim() ?? "";
    return opens === closes && /[;{}]$/.test(before);
  };
  const lineStart = (n) => lines.slice(0, n - 1).join("\n").length + (n > 1 ? 1 : 0);
  for (let n = 1; n <= lines.length; n++) {
    if (!statement(n) || typed.has(n)) continue;
    const a = lineStart(n);
    const b = a + lines[n - 1].length;
    found.push({ file, line: n, cls: "statement deleted", from: lines[n - 1].trim(),
      to: "", a, b });
    if (statement(n + 1) && lines[n].trim() !== lines[n - 1].trim()) {
      const a2 = lineStart(n + 1);
      const b2 = a2 + lines[n].length;
      const indent = (s) => /^\s*/.exec(s)[0];
      const swapped = `${indent(lines[n - 1])}${lines[n].trim()}\n`
        + `${indent(lines[n])}${lines[n - 1].trim()}`;
      found.push({ file, line: n, cls: "statements swapped", from: lines[n - 1].trim(),
        to: lines[n].trim(), a, b: b2, replacement: swapped });
    }
  }
  return found.sort((x, y) => x.a - y.a || x.cls.localeCompare(y.cls) ||
    x.to.localeCompare(y.to));
}

const SKIP_CLASSES = new Set(
  (process.env.MUTATE_SKIP_CLASSES ?? "string,return,statements swapped").split(","),
);

export function all(root) {
  let id = 0;
  return FILES.flatMap((file) =>
    candidates(file, readFileSync(join(root, file), "utf8"))
      .filter((m) => !SKIP_CLASSES.has(m.cls))
      .map((m) => ({ id: ++id, ...m })));
}

function parses(text) {
  const dir = mkdtempSync(join(tmpdir(), "mutant-parse-"));
  try {
    const js = stripTypeScriptTypes(text);
    writeFileSync(join(dir, "m.mjs"), js);
    return spawnSync(process.execPath, ["--check", join(dir, "m.mjs")]).status === 0;
  } catch {
    return false;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const [mode, root, target, idText] = process.argv.slice(2);
if (mode === "list") {
  for (const m of all(root)) {
    const { a, b, replacement, ...show } = m;
    console.log(JSON.stringify(show));
  }
} else if (mode === "apply") {
  const m = all(root).find((x) => x.id === Number(idText));
  if (m === undefined) throw new Error(`no mutant ${idText}`);
  const original = readFileSync(join(root, m.file), "utf8");
  const text = original.slice(0, m.a) + (m.replacement ?? m.to) + original.slice(m.b);
  if (!parses(text)) console.log("noparse");
  else {
    writeFileSync(join(target, m.file), text);
    console.log("ok");
  }
}
