// file: examples/5.10/lab-b-config-mutants.mjs
// The generated mutants of Lab B (Section 5.10.12). Lab B adds no TypeScript to the app:
// what its tests guard is the Dockerfile, its ignore file, and the two lists of
// package.json and of the lock file's root entry. mutate.mjs lexes TypeScript, so this
// generator applies the same idea to those files: one mutant per place an operator
// class applies, in a fixed order, the same list from the same source. It never runs a
// test (probe-lab-b-mutants.sh does). Classes:
//   Dockerfile: instruction deleted, flag removed, number changed, stage alias
//     renamed, stage reference renamed, base image floating, digest changed, node
//     version changed, environment value changed, user changed
//   Dockerfile.dockerignore: entry deleted
//   package.json and package-lock.json (the root entry): dependency deleted,
//     dependency moved to the other list, range loosened (a caret), version changed (last
//     number plus one). Only for the packages that api-nest/src and api-nest/test
//     import, and for typescript and fastify: the lists of the web apps are not guarded
//     by any Lab B test.
// A JSON file is rewritten with JSON.stringify(_, null, 2); the listing stops if that is
// not byte for byte the file (it is, for both). Usage:
//   node lab-b-config-mutants.mjs list <root>
//   node lab-b-config-mutants.mjs apply <root> <target> <id>   (prints ok)
// <root> is a tree that holds acme-orders (the LIVE tree); <target> is the scratch
// acme-orders that is changed.
import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { builtinModules } from "node:module";
import { join } from "node:path";

const DOCKERFILE = "api-nest/Dockerfile";
const IGNORE = "api-nest/Dockerfile.dockerignore";
const PACKAGE = "package.json";
const LOCK = "package-lock.json";

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (name === "dist" || name === "node_modules") return [];
    return statSync(full).isDirectory() ? walk(full) : full.endsWith(".mts") ? [full] : [];
  });
}

// The package names that api-nest/src and api-nest/test import, plus typescript, fastify.
function guarded(root) {
  const names = new Set(["typescript", "fastify"]);
  const from = /(?:^|\n)\s*(?:import|export)\s[^;]*?\sfrom\s+"([^".#][^"]*)"/g;
  for (const dir of ["api-nest/src", "api-nest/test"]) {
    for (const file of walk(join(root, dir))) {
      for (const match of readFileSync(file, "utf8").matchAll(from)) {
        const spec = match[1];
        if (spec.startsWith("node:") || builtinModules.includes(spec)) continue;
        const parts = spec.split("/");
        names.add(spec.startsWith("@") ? parts.slice(0, 2).join("/") : parts[0]);
      }
    }
  }
  names.delete("acme-orders");
  return names;
}

// Dockerfile instructions: { a, b, text } with text joined over backslash lines.
function instructions(src) {
  const found = [];
  let offset = 0;
  let current = null;
  for (const line of src.split("\n")) {
    const a = offset;
    offset += line.length + 1;
    if (current === null) {
      if (line.trim() === "" || line.trim().startsWith("#")) continue;
      current = { a, b: a + line.length, text: line };
    } else {
      current.b = a + line.length;
      current.text += `\n${line}`;
    }
    if (!line.endsWith("\\")) { found.push(current); current = null; }
  }
  return found;
}

const lineOf = (src, offset) => src.slice(0, offset).split("\n").length;
const bump = (version) => version.replace(/(\d+)$/, (n) => String(Number(n) + 1));

function dockerfile(src) {
  const out = [];
  const add = (cls, a, b, to) =>
    out.push({ file: DOCKERFILE, line: lineOf(src, a), cls, from: src.slice(a, b), to, a, b });
  for (const ins of instructions(src)) {
    const { a, b, text } = ins;
    add("instruction deleted", a, b, "");
    for (const m of text.matchAll(/ --[a-z-]+(=[^\s",\]]+)?/g)) {
      add("flag removed", a + m.index, a + m.index + m[0].length, "");
    }
    for (const m of text.matchAll(/(?<![\w.:-])\d+(?:(?=s\b)|(?![\w.]))/g)) {
      add("number changed", a + m.index, a + m.index + m[0].length, String(Number(m[0]) + 1));
    }
    const as = /^(FROM .* AS )(\w+)$/.exec(text);
    if (as) add("stage alias renamed", a + as[1].length, b, `${as[2]}x`);
    const fromRef = /--from=(\w+)/.exec(text);
    if (fromRef) {
      add("stage reference renamed", a + fromRef.index + 7, a + fromRef.index + 7 + fromRef[1].length,
        `${fromRef[1]}x`);
    }
    if (text.startsWith("FROM ${BASE_IMAGE}")) {
      add("base image floating", a + 5, a + 18, "node:latest");
    }
    if (text.startsWith("ARG BASE_IMAGE=")) {
      const at = text.indexOf("@${DIGEST}");
      add("base image floating", a + at, a + at + 10, "");
    }
    const digest = /^ARG DIGEST=sha256:[0-9a-f]+$/.exec(text);
    if (digest) add("digest changed", b - 1, b, text.at(-1) === "0" ? "1" : "0");
    const version = /^ARG NODE_VERSION=(\S+)$/.exec(text);
    if (version) add("node version changed", a + 18, b, bump(version[1]));
    if (text.startsWith("ENV ")) {
      for (const m of text.matchAll(/(\w+)=(\S+)/g)) {
        const start = a + m.index + m[1].length + 1;
        add("environment value changed", start, start + m[2].length, `${m[2]}x`);
      }
    }
    if (text === "USER node") add("user changed", a + 5, b, "root");
  }
  return out;
}

function ignoreFile(src) {
  const out = [];
  let offset = 0;
  for (const line of src.split("\n")) {
    const a = offset;
    offset += line.length + 1;
    if (line === "" || line.startsWith("#")) continue;
    out.push({ file: IGNORE, line: lineOf(src, a), cls: "entry deleted", from: line, to: "",
      a, b: a + line.length + 1 });
  }
  return out;
}

// A JSON edit: rewrite the text from the parsed object, so `from` and `to` are the new
// and old line of the entry, found by a search in the text.
function jsonLists(file, src, root) {
  const text = src;
  const where = (name, list) => {
    const head = text.indexOf(`"${list}": {`);
    return lineOf(text, text.indexOf(`"${name}":`, head));
  };
  const out = [];
  const names = guarded(root);
  const lists = (obj) => (file === PACKAGE ? obj : obj.packages[""]);
  const base = JSON.parse(text);
  if (`${JSON.stringify(base, null, 2)}\n` !== text) {
    throw new Error(`${file} is not JSON.stringify(_, null, 2)`);
  }
  const mutate = (cls, edit) => {
    const obj = JSON.parse(text);
    edit(lists(obj));
    out.push({ file, cls, edit: `${JSON.stringify(obj, null, 2)}\n` });
  };
  for (const list of ["dependencies", "devDependencies"]) {
    const other = list === "dependencies" ? "devDependencies" : "dependencies";
    for (const name of Object.keys(lists(base)[list]).filter((n) => names.has(n))) {
      const pin = lists(base)[list][name];
      const entry = { file, line: where(name, list), name, pin };
      const sorted = (obj) => Object.fromEntries(Object.entries(obj)
        .sort(([x], [y]) => x.localeCompare(y)));
      mutate("dependency deleted", (l) => { delete l[list][name]; });
      out.at(-1).meta = { ...entry, from: `"${name}": "${pin}"`, to: "(deleted)" };
      mutate("dependency moved", (l) => {
        delete l[list][name];
        l[other] = sorted({ ...l[other], [name]: pin });
      });
      out.at(-1).meta = { ...entry, from: `${list}: "${name}"`, to: `${other}: "${name}"` };
      mutate("range loosened", (l) => { l[list][name] = `^${pin}`; });
      out.at(-1).meta = { ...entry, from: `"${name}": "${pin}"`, to: `"${name}": "^${pin}"` };
      mutate("version changed", (l) => { l[list][name] = bump(pin); });
      out.at(-1).meta = { ...entry, from: `"${name}": "${pin}"`, to: `"${name}": "${bump(pin)}"` };
    }
  }
  return out.map(({ file: f, cls, edit, meta }) => ({
    file: f, line: meta.line, cls, from: meta.from, to: meta.to, whole: edit,
  }));
}

export function all(root) {
  const read = (f) => readFileSync(join(root, f), "utf8");
  return [
    ...dockerfile(read(DOCKERFILE)),
    ...ignoreFile(read(IGNORE)),
    ...jsonLists(PACKAGE, read(PACKAGE), root),
    ...jsonLists(LOCK, read(LOCK), root),
  ].map((m, i) => ({ id: i + 1, ...m }));
}

const [mode, root, target, idText] = process.argv.slice(2);
if (mode === "list") {
  for (const m of all(root)) {
    const { a, b, whole, ...show } = m;
    console.log(JSON.stringify(show));
  }
} else if (mode === "apply") {
  const m = all(root).find((x) => x.id === Number(idText));
  if (m === undefined) throw new Error(`no mutant ${idText}`);
  if (m.whole !== undefined) writeFileSync(join(target, m.file), m.whole);
  else {
    const original = readFileSync(join(root, m.file), "utf8");
    writeFileSync(join(target, m.file), original.slice(0, m.a) + m.to + original.slice(m.b));
  }
  console.log("ok");
}
