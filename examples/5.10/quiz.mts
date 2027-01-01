// file: examples/5.10/quiz.mts
// The 5.10.15 quiz: one program, one line of output for each of the nine items.
// No server, port, pid, path or clock. Usage (repository root):
//   node examples/5.10/quiz.mts
import "reflect-metadata";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ConsoleLogger, Logger, Module } from "@nestjs/common";
import type { LoggerService } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import * as terminus from "@nestjs/terminus";
import Fastify from "fastify";
import ts from "typescript";

const lines: string[] = [];
const say = (n: number, text: string): void => {
  lines[n] = `${n} ${text}`;
};

// 1. What a LoggerService receives for Logger.error("failed", "Ctx").
const seen: unknown[][] = [];
const recorder = { error: (...args: unknown[]) => void seen.push(args) };
Logger.overrideLogger(recorder as unknown as LoggerService);
Logger.error("failed", "Ctx");
say(1, JSON.stringify(seen[0]));

// 2. What ConsoleLogger v12 prints for an apiKey it is told to redact.
const write = process.stdout.write.bind(process.stdout);
let printed = "";
process.stdout.write = ((chunk: string | Uint8Array): boolean => {
  printed += String(chunk);
  return true;
}) as typeof process.stdout.write;
const logger = new ConsoleLogger("Acme", { json: true, redact: ["apiKey"] });
logger.log("made", { apiKey: "k" });
process.stdout.write = write;
say(2, JSON.stringify((JSON.parse(printed) as { params: unknown }).params));

// 3. Does Terminus 12 still export the v11 HealthIndicator class?
say(3, `HealthIndicator ${"HealthIndicator" in terminus}, ` +
  `HealthIndicatorService ${"HealthIndicatorService" in terminus}`);

// 4. SIGTERM listeners: before, after enableShutdownHooks, after close.
class Empty {}
Module({})(Empty);
const count = (): number => process.listenerCount("SIGTERM");
const before = count();
const app = await NestFactory.createApplicationContext(Empty, { logger: false });
app.enableShutdownHooks();
const during = count();
await app.close();
say(4, `${before}, ${during}, ${count()}`);

// 5. Which response methods a Fastify reply has.
const fastify = Fastify();
let has = "";
fastify.get("/", async (_request, reply) => {
  const names = ["status", "code", "json", "set"] as const;
  has = names.filter((n) => typeof (reply as unknown as Record<string, unknown>)[n]
    === "function").join(" ");
  return "ok";
});
await fastify.inject({ method: "GET", url: "/" });
await fastify.close();
say(5, has);

// 6. The file that --cpu-prof writes.
const dir = mkdtempSync(join(tmpdir(), "quiz-"));
try {
  spawnSync(process.execPath, ["--cpu-prof", `--cpu-prof-dir=${dir}`, "-e", ""]);
  say(6, readdirSync(dir).map((f) => f.slice(f.lastIndexOf("."))).join(" "));
} finally {
  rmSync(dir, { recursive: true });
}

// 7. tsc with noCheck on a type error: what it reports and whether it emits.
const options: ts.CompilerOptions = {
  target: ts.ScriptTarget.ES2024, module: ts.ModuleKind.NodeNext, strict: true,
  skipLibCheck: true, types: [], noCheck: true,
};
const host = ts.createCompilerHost(options);
const original = host.getSourceFile.bind(host);
host.getSourceFile = (name, lang, ...rest) => name === "a.mts"
  ? ts.createSourceFile(name, 'export const n: number = "x";', lang)
  : original(name, lang, ...rest);
let emitted = "";
host.writeFile = (_name, text) => { emitted = text.trim(); };
const program = ts.createProgram(["a.mts"], options, host);
program.emit();
const reported = ts.getPreEmitDiagnostics(program).length;
say(7, `${reported} errors reported, emitted ${emitted}`);

// 8. Exit code of a deprecation warning, without and with --throw-deprecation.
const warn = 'process.emitWarning("old", { type: "DeprecationWarning", code: "D" })';
const exits = ["", "--throw-deprecation"].map((flag) => spawnSync(process.execPath,
  [...(flag ? [flag] : []), "-e", warn], { stdio: "ignore" }).status);
say(8, exits.join(" and "));

// 9. Runtime dependencies of Fastify and of Hono, from the installed manifests.
const deps = (name: string): number => Object.keys((JSON.parse(readFileSync(
  join(process.cwd(), "node_modules", name, "package.json"), "utf8")) as {
  dependencies?: object }).dependencies ?? {}).length;
say(9, `fastify ${deps("fastify")}, hono ${deps("hono")}`);

console.log(lines.filter(Boolean).join("\n"));
