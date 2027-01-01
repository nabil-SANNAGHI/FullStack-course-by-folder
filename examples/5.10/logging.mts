// file: examples/5.10/logging.mts
// What Nest writes and what a LoggerService receives (Section 5.10.2). The static
// logger of Nest is process-wide, so each case runs in a child that is this compiled
// file with a name. The parent prints what the children print. A recorder replaces
// the console; lines of the default logger are counted, never shown. No port, pid,
// time or path is printed: the sinks drop `time`, and the stack is a fixed string.
import "reflect-metadata";
import { spawnSync } from "node:child_process";
import { ConsoleLogger, Controller, Get, Logger, Module } from "@nestjs/common";
import type { LoggerService } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { createPartLogger, NestLogger } from "./nest-logger-cut.mts";
import type { Level } from "./nest-logger-cut.mts";

const STACK = "Error: no\n    at pay (o:1:1)";
const mode = process.argv[2];
const seen: string[] = [];
const note = (kind: string) => (m: unknown, ...p: unknown[]): void =>
  void seen.push(`${kind} ${JSON.stringify([m, ...p])}`);
const recorder: LoggerService = {
  log: note("log"), error: note("error"), warn: note("warn"),
  debug: note("debug"), verbose: note("verbose"), fatal: note("fatal"),
};

@Controller()
class PingController {
  @Get("ping") ping(): string { return "pong"; }
}
@Module({ controllers: [PingController] })
class AppModule {}

function child(name: string): string {
  const run = spawnSync(process.execPath, [process.argv[1] as string, name],
    { encoding: "utf8" });
  return run.stdout.trimEnd();
}

// Count what the default logger prints, show nothing of it.
function countDefault(): () => number {
  let lines = 0;
  process.stdout.write = ((chunk: string | Uint8Array): boolean => {
    if (String(chunk).includes("\n")) lines++;
    return true;
  }) as typeof process.stdout.write;
  return () => lines;
}

async function buffered(useRecorder: boolean, buffer: boolean): Promise<void> {
  const write = process.stdout.write.bind(process.stdout);
  const count = countDefault();
  const app = await NestFactory.create(AppModule,
    { abortOnError: false, bufferLogs: buffer });
  if (useRecorder) app.useLogger(recorder);
  await app.init();
  await app.close();
  process.stdout.write = write;
  console.log(`bufferLogs ${buffer}, useLogger ${useRecorder}: recorder`
    + ` ${seen.length}, default logger ${count()}`);
}

// The lab's adapter over the cut Part 04 logger; `level` is the service's LOG_LEVEL.
async function adapted(level: Level): Promise<void> {
  const rows: string[] = [];
  const sink = (line: string): void => {
    const { time: _time, ...row } = JSON.parse(line) as Record<string, unknown>;
    rows.push(JSON.stringify(row));
  };
  const nest = new NestLogger(createPartLogger(sink, level));
  const app = await NestFactory.create(AppModule,
    { abortOnError: false, bufferLogs: true });
  app.useLogger(nest);
  await app.init();
  const orders = new Logger("Shop");
  orders.log("stored", { apiKey: "k" });
  orders.error("failed", STACK);
  await app.close();
  console.log(`level ${level}: ${rows.length} rows`);
  // Nest's own rows are shown as level and context; their messages are left out.
  for (const row of rows) {
    const { level: l, context } = JSON.parse(row) as Record<string, string>;
    console.log(context === "Shop" ? row : JSON.stringify({ level: l, context }));
  }
}

// What a first draft does: the first extra string is the context.
function naive(): void {
  const rows: string[] = [];
  const draft: Pick<LoggerService, "error"> = {
    error: (m, ...p) => void rows.push(JSON.stringify({ msg: m, context: p[0] })),
  };
  Logger.overrideLogger(draft as LoggerService);
  new Logger("Shop").error("failed", STACK);
  console.log(rows.join("\n"));
}

if (mode === undefined) {
  console.log("== 1. what a LoggerService receives");
  console.log(child("args"));
  console.log("== 2. bufferLogs");
  for (const name of ["default", "buffer", "buffer-never"]) console.log(child(name));
  console.log("== 3. the adapter, at info and at debug");
  console.log(child("info"));
  console.log(child("debug"));
  console.log("== 4. a first draft of the adapter");
  console.log(child("naive"));
  console.log("== 5. ConsoleLogger v12 with json: true");
  console.log(child("json"));
} else if (mode === "args") {
  Logger.overrideLogger(recorder);
  Logger.log("created", { id: 1 }, "Ctx");
  Logger.error("failed", "STACK", "Ctx");
  Logger.error("failed", "Ctx");
  new Logger("Local").warn("from an instance");
  for (const line of seen) console.log(line);
} else if (mode === "default") await buffered(true, false);
else if (mode === "buffer") await buffered(true, true);
else if (mode === "buffer-never") await buffered(false, true);
else if (mode === "info" || mode === "debug") await adapted(mode);
else if (mode === "naive") naive();
else if (mode === "json") {
  const logger = new ConsoleLogger("Acme", { json: true, redact: ["apiKey"] });
  const rows: string[] = [];
  const write = process.stdout.write.bind(process.stdout);
  process.stdout.write = ((chunk: string | Uint8Array): boolean => {
    const { pid: _pid, timestamp: _timestamp, ...row } =
      JSON.parse(String(chunk)) as Record<string, unknown>;
    rows.push(JSON.stringify(row));
    return true;
  }) as typeof process.stdout.write;
  logger.log("made", { apiKey: "k" });
  process.stdout.write = write;
  console.log(rows.join("\n"));
}
