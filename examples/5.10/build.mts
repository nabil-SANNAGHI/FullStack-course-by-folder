// file: examples/5.10/build.mts
// Building for production (Section 5.10.8). Part one gives the TypeScript compiler's
// API one decorated source and reports what it emits (design:paramtypes, the metadata
// Nest's injection reads) with and without emitDecoratorMetadata, then one type error
// with the type check and with `noCheck`, the flag that `npm run build:nest` passes to
// tsc. Part two reads the cut copy of the image file (examples/5.10/Dockerfile-cut) and
// a broken variant of it. Nothing is written to disk; no port, pid, path or duration
// is printed.
import { readFileSync } from "node:fs";
import ts from "typescript";

const decorated = `
function Injectable(): ClassDecorator { return () => {}; }
@Injectable() export class Repo {}
@Injectable() export class Service { constructor(repo: Repo) { void repo; } }
`;
const wrong = `export const n: number = "not a number";\n`;

// One in-memory file through the compiler: what it emits and what it reports.
function compile(source: string, extra: ts.CompilerOptions) {
  const options: ts.CompilerOptions = {
    target: ts.ScriptTarget.ES2024, module: ts.ModuleKind.NodeNext, strict: true,
    experimentalDecorators: true, skipLibCheck: true, types: [], ...extra,
  };
  const host = ts.createCompilerHost(options);
  const original = host.getSourceFile.bind(host);
  host.getSourceFile = (name, lang, ...rest) => name === "a.mts"
    ? ts.createSourceFile(name, source, lang) : original(name, lang, ...rest);
  let emitted = "";
  host.writeFile = (_name, text) => { emitted = text; };
  const program = ts.createProgram(["a.mts"], options, host);
  const result = program.emit();
  const reported = [...ts.getPreEmitDiagnostics(program), ...result.diagnostics]
    .map((d) => `TS${d.code}`);
  return { emitted, reported };
}

console.log("== tsc on a service whose constructor takes a Repo");
for (const emitDecoratorMetadata of [true, false]) {
  const { emitted } = compile(decorated, { emitDecoratorMetadata });
  const line = emitted.split("\n").find((l) => l.includes("design:paramtypes"));
  const shown = line?.trim() ?? "no metadata";
  console.log(`emitDecoratorMetadata ${emitDecoratorMetadata}: ${shown}`);
}
console.log("== tsc on a number assigned a string");
for (const noCheck of [false, true]) {
  const { emitted, reported } = compile(wrong, { noCheck });
  const says = reported.join(", ") || "nothing";
  const code = emitted.split("\n").filter((l) => l.startsWith("export")).join("");
  console.log(`noCheck ${noCheck}: reports ${says}; emits ${code}`);
}

// The checks a reader can run on an image file without a daemon (Lab B pins them).
function problems(file: string): string[] {
  const stages = file.split(/^FROM /m).slice(1);
  const runner = stages.at(-1) ?? "";
  const checks: [string, boolean][] = [
    ["the base image has a digest", /^ARG DIGEST=sha256:[0-9a-f]{64}$/m.test(file)],
    ["the runner stage runs as node", /^USER node$/m.test(runner)],
    ["production dependencies only", /^RUN npm ci --omit=dev\b/m.test(file)],
    ["the runner copies them from deps", runner.includes("COPY --from=deps")],
    ["CMD is exec form", /^CMD \[/m.test(file)],
  ];
  return checks.filter(([, ok]) => !ok).map(([name]) => name);
}

const cut = readFileSync("examples/5.10/Dockerfile-cut", "utf8");
console.log("== the cut copy of api-nest/Dockerfile");
console.log(`failed checks: ${problems(cut).join("; ") || "none"}`);
const broken = cut
  .replace(/^ARG DIGEST=.*$/m, "ARG DIGEST=")
  .replace(/^USER node\n/m, "")
  .replace(" --omit=dev", "")
  .replace(/^CMD \[.*\n.*\]$/m, "CMD node api-nest/dist/api-nest/bin/serve-nest.mjs");
console.log("== a variant with the digest, USER, --omit=dev and exec form removed");
for (const name of problems(broken)) console.log(`failed: ${name}`);
