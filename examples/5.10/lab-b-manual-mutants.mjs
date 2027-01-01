// file: examples/5.10/lab-b-manual-mutants.mjs
// The hand-written mutants of Lab B (Section 5.10.12), in the form of
// lab-a-manual-mutants.mjs: the changes the generator of lab-b-config-mutants.mjs does not
// make. A Dockerfile instruction commented out in every line (the mutant that a test
// matching `HEALTHCHECK` anywhere in the text accepts), a shell-form CMD, a probe that
// asks another route or inverts its answer, an application source that imports a package
// the production list lacks, a row of course/versions.md that drifts, and six changes to
// the load script that the adapters test runs (Section 4.9.9's file, not Lab B's: the
// test asserts shape only, so some of them live). An edit whose text is not in the file
// exactly once stops the listing. A path that starts with ../ is relative to acme-orders.
//   node lab-b-manual-mutants.mjs list <root>
//   node lab-b-manual-mutants.mjs apply <root> <target> <id>   (prints ok)
import { readFileSync, writeFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { join } from "node:path";

const DOCKERFILE = "api-nest/Dockerfile";
const LOAD = "server/bin/load.mts";
const VERSIONS = "../course/versions.md";
const AUDIT = "api-nest/src/audit/audit.handler.mts";
const AUDIT_IMPORT = 'import { EventPattern, Payload } from "@nestjs/microservices";';
const PROBE_TAIL = "/livez`).then(r=>process.exit(+!r.ok))";
const m = (file, cls, ...edits) => ({ file, cls, edits });
export const MUTANTS = [
  m(DOCKERFILE, "probe commented out", ["HEALTHCHECK --interval", "# HEALTHCHECK --interval"],
    ['\n  CMD ["node", "-e", \\\n  "fetch(', '\n#  CMD ["node", "-e", \\\n#  "fetch(']),
  m(DOCKERFILE, "probe route", ["/livez`).then", "/readyz`).then"]),
  m(DOCKERFILE, "probe answer inverted", [PROBE_TAIL, "/livez`).then(r=>process.exit(+r.ok))"]),
  m(DOCKERFILE, "probe port", ["${process.env.PORT}/livez", "${process.env.PORT}1/livez"]),
  m(DOCKERFILE, "shell-form command", [
    'CMD ["node", "--max-old-space-size-percentage=75", \\\n  "api-nest/dist/api-nest/bin/serve-nest.mjs"]',
    "CMD node --max-old-space-size-percentage=75 api-nest/dist/api-nest/bin/serve-nest.mjs"]),
  m(DOCKERFILE, "data directory owner", ["mkdir /data && chown node:node /data", "mkdir /data"]),
  m(DOCKERFILE, "data directory", ["mkdir /data &&", "mkdir /datax &&"]),
  m(DOCKERFILE, "dev dependencies shipped", [
    "FROM ${BASE_IMAGE} AS deps\nWORKDIR /app\nCOPY package.json package-lock.json ./\nRUN npm ci --omit=dev --ignore-scripts",
    "FROM ${BASE_IMAGE} AS deps\nWORKDIR /app\nCOPY package.json package-lock.json ./\nRUN npm ci --ignore-scripts"]),
  m(DOCKERFILE, "runner builds", ["RUN mkdir /data", "RUN npm run build:nest\nRUN mkdir /data"]),
  m("package.json", "typescript 7", ['"typescript": "6.0.3"', '"typescript": "7.1.2"']),
  m("package.json", "terminus drifts", ['"@nestjs/terminus": "12.2.1"', '"@nestjs/terminus": "12.2.0"']),
  m("package.json", "core range", ['"@nestjs/core": "12.8.0"', '"@nestjs/core": "^12.8.0"']),
  m("package.json", "microservices back in devDependencies",
    ['    "@nestjs/microservices": "12.8.0",\n    "@nestjs/platform-express"', '    "@nestjs/platform-express"'],
    ['    "@nestjs/platform-fastify": "12.8.0",', '    "@nestjs/microservices": "12.8.0",\n    "@nestjs/platform-fastify": "12.8.0",']),
  m(AUDIT, "source imports typescript", [AUDIT_IMPORT, `${AUDIT_IMPORT}\nimport "typescript";`]),
  m(AUDIT, "source imports a test package", [AUDIT_IMPORT, `${AUDIT_IMPORT}\nimport "@nestjs/testing";`]),
  m(AUDIT, "source imports the fastify adapter",
    [AUDIT_IMPORT, `${AUDIT_IMPORT}\nimport "@nestjs/platform-fastify";`]),
  m(AUDIT, "source imports a package the list lacks", [AUDIT_IMPORT, `${AUDIT_IMPORT}\nimport "vite";`]),
  m(VERSIONS, "core row drifts", ["| NestJS (@nestjs/core) | 12.8.0 |", "| NestJS (@nestjs/core) | 12.7.6 |"]),
  m(VERSIONS, "typescript row drifts", ["| TypeScript | 6.0.3 |", "| TypeScript | 6.0.2 |"]),
  m(VERSIONS, "terminus rows drift", ["| @nestjs/terminus | 12.2.1 |", "| @nestjs/terminus | 12.2.0 |"],
    ["| @nestjs/terminus (Chapter 5.10) | 12.2.1 (re-verified", "| @nestjs/terminus (Chapter 5.10) | 12.2.0 (re-verified"]),
  m(VERSIONS, "terminus row one of two drifts", ["| @nestjs/terminus | 12.2.1 |", "| @nestjs/terminus | 12.2.0 |"]),
  m(LOAD, "failures not counted", ["        if (!res.ok) failed++;\n", ""]),
  m(LOAD, "one request too many", ["while (started < options.requests)", "while (started <= options.requests)"]),
  m(LOAD, "loop never ends", ["while (started < options.requests)", "while (true)"]),
  m(LOAD, "throughput zero", ["throughput: Math.round(options.requests / seconds)", "throughput: 0"]),
  m(LOAD, "percentiles unsorted", ["sort((a, b) => a - b)", "sort((a, b) => b - a)"]),
  m(LOAD, "samples dropped", ["      times.push(performance.now() - begin);\n", ""]),
].map((mutant, i) => ({ id: i + 1, ...mutant }));

function parses(text) {
  try {
    stripTypeScriptTypes(text);
    return true;
  } catch {
    return false;
  }
}

const [mode, root, target, idText] = process.argv.slice(2);
function change(mutant, text) {
  return mutant.edits.reduce((out, [from, to]) => {
    const first = out.indexOf(from);
    if (first < 0 || out.indexOf(from, first + 1) >= 0) {
      throw new Error(`mutant ${mutant.id}: "${from.trim()}" is not there exactly once`);
    }
    return out.slice(0, first) + to + out.slice(first + from.length);
  }, text);
}
const lineOf = (mutant, text) =>
  text.slice(0, text.indexOf(mutant.edits[0][0])).split("\n").length;
if (mode === "list") {
  for (const mutant of MUTANTS) {
    const text = readFileSync(join(root, mutant.file), "utf8");
    change(mutant, text); // validates every edit
    const [from, to] = mutant.edits[0];
    const cut = (s) => (s.length > 60 ? `${s.trim().slice(0, 57).split("\n")[0]}...` : s.trim());
    console.log(JSON.stringify({
      id: mutant.id, file: mutant.file, line: lineOf(mutant, text), cls: mutant.cls,
      from: cut(from), to: to.trim() === "" ? "(deleted)" : cut(to),
    }));
  }
} else if (mode === "apply") {
  const mutant = MUTANTS.find((x) => x.id === Number(idText));
  if (mutant === undefined) throw new Error(`no mutant ${idText}`);
  const text = change(mutant, readFileSync(join(root, mutant.file), "utf8"));
  if (mutant.file.endsWith(".mts") && !parses(text)) console.log("noparse");
  else {
    writeFileSync(join(target, mutant.file), text);
    console.log("ok");
  }
}
