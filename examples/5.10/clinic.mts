// file: examples/5.10/clinic.mts
// Six mistakes of Chapter 5.10, each run as it goes wrong and as it is fixed (Section
// 5.10.13). The parent forks this compiled file once per case (a child, because Nest's
// static logger and the process signals belong to the process). Ports are 0, never
// printed; nothing waits on a clock; no pid, time, path or duration is printed. The
// throughput case prints ratios as yes or no, never a number.
import "reflect-metadata";
import { spawn, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync }
  from "node:fs";
import type { Server } from "node:http";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { createInterface } from "node:readline";
import { pathToFileURL } from "node:url";
import {
  Catch, Controller, Get, HttpException, Injectable, Module, Res,
} from "@nestjs/common";
import type {
  ArgumentsHost, ExceptionFilter, INestApplication, LoggerService,
  OnApplicationShutdown,
} from "@nestjs/common";
import { APP_FILTER, NestFactory } from "@nestjs/core";
import { FastifyAdapter } from "@nestjs/platform-fastify";
import { HealthCheck, HealthCheckService, TerminusModule } from "@nestjs/terminus";
import type { HealthCheckResult } from "@nestjs/terminus";
import type { Response } from "express";
import { ExpressForm, Neutral } from "./adapter-filters-cut.mts";
import { createCoordinator, say } from "./coordinator-cut.mts";
import {
  HealthDetailsController, READINESS, ReadinessIndicator,
} from "./terminus-cut.mts";

const [, , mode] = process.argv;
const draining = { state: "draining", reasons: ["draining"] };
const source = async () => draining;

// 1. The details route, first draft (no catch) beside the lab's (the catch).
@Controller()
class Readyz {
  @Get("readyz") readyz(@Res({ passthrough: true }) res: Response): object {
    res.status(503);
    return { status: "not ready" };
  }
}
@Controller("draft")
class Draft {
  private readonly health: HealthCheckService;
  private readonly readiness: ReadinessIndicator;
  constructor(h: HealthCheckService, r: ReadinessIndicator) {
    this.health = h; this.readiness = r;
  }
  @Get() @HealthCheck()
  details(): Promise<HealthCheckResult> {
    return this.health.check([() => this.readiness.check("readiness")]);
  }
}
@Catch()
class Global implements ExceptionFilter { // stands for AppExceptionFilter (5.5.9)
  catch(exception: unknown, host: ArgumentsHost): void {
    const status = exception instanceof HttpException ? exception.getStatus() : 500;
    const code = status >= 500 ? "INTERNAL" : "BAD_REQUEST";
    host.switchToHttp().getResponse<Response>().status(status).json({ error: { code } });
  }
}
@Module({
  imports: [TerminusModule.forRoot({ logger: false, errorLogStyle: "json" })],
  controllers: [Readyz, Draft, HealthDetailsController],
  providers: [ReadinessIndicator, { provide: READINESS, useValue: source },
    { provide: APP_FILTER, useClass: Global }],
})
class DetailsApp {}

const base = (app: INestApplication): string =>
  `http://127.0.0.1:${(app.getHttpServer().address() as AddressInfo).port}`;
const quiet = { logger: false, abortOnError: false } as const;

async function details(): Promise<void> {
  const app = await NestFactory.create(DetailsApp, quiet);
  await app.listen(0, "127.0.0.1");
  for (const [label, url] of [["/readyz", "/readyz"],
    ["first draft", "/draft"], ["fixed", "/health/details"]] as const) {
    const res = await fetch(base(app) + url, { signal: AbortSignal.timeout(5_000) });
    const text = await res.text();
    const body = JSON.parse(text) as Record<string, Record<string, unknown>>;
    const reasons = (body["error"]?.["readiness"] as { reasons?: string[] } | undefined)
      ?.reasons;
    const shown = reasons === undefined ? text : `status ${String(body["status"])}, `
      + `readiness down: ${JSON.stringify(reasons)}`;
    console.log(`  ${label}: ${res.status} ${shown}`);
  }
  await app.close();
}

// 2. bufferLogs: true, with and without useLogger.
@Controller() class Ping { @Get("ping") ping(): string { return "pong"; } }
@Module({ controllers: [Ping] }) class PingApp {}

async function logs(useLogger: boolean): Promise<void> {
  const seen: string[] = [];
  const recorder = { log: (m: unknown) => void seen.push(String(m)) } as LoggerService;
  let lines = 0;
  const write = process.stdout.write.bind(process.stdout);
  process.stdout.write = ((chunk: string | Uint8Array): boolean => {
    if (String(chunk).includes("\n")) lines++;
    return true;
  }) as typeof process.stdout.write;
  const app = await NestFactory.create(PingApp,
    { abortOnError: false, bufferLogs: true });
  if (useLogger) app.useLogger(recorder);
  await app.init();
  await app.close();
  process.stdout.write = write;
  console.log(`  useLogger ${useLogger}: the logger got ${seen.length} lines,`
    + ` the default console got ${lines}`);
}

// 3. Two owners of the signal, and one.
@Injectable()
class Hooks implements OnApplicationShutdown {
  onApplicationShutdown(signal?: string): void { say(`hooks signal ${signal}`); }
}
@Module({ providers: [Hooks] }) class ShutdownApp {}

async function owner(both: boolean): Promise<void> {
  const app = await NestFactory.create(ShutdownApp, { ...quiet });
  if (both) app.enableShutdownHooks(["SIGTERM"]);
  await app.init();
  const server = createServer(); // holds the process, as the listener does
  await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
  createCoordinator([
    { name: "drain", run: () => new Promise<void>((ok) => server.close(() => ok())) },
    { name: "nest", run: () => app.close() },
  ]).installSignals();
  say(`listeners ${process.listenerCount("SIGTERM")}`);
  say("READY");
}

function signalled(child: string): Promise<{ lines: string[]; status: string }> {
  return new Promise((resolve) => {
    const run = spawn(process.execPath, [process.argv[1] as string, child],
      { stdio: ["ignore", "pipe", "inherit"] });
    const lines: string[] = [];
    let status = "";
    const exited = new Promise<void>((ok) => run.on("exit", (code, signal) => {
      status = `code=${code} signal=${signal}`;
      ok();
    }));
    const rl = createInterface({ input: run.stdout });
    rl.on("line", (line) => {
      if (line === "READY") run.kill("SIGTERM");
      else lines.push(line);
    });
    rl.on("close", () => void exited.then(() => resolve({ lines, status })));
  });
}

// 4. An Express-form filter on Fastify.
@Controller() class Teapot {
  @Get("teapot") teapot(): never { throw new HttpException("short", 418); }
}
async function fastify(): Promise<void> {
  const filters = [["express-form", ExpressForm], ["neutral", Neutral]] as const;
  for (const [label, filter] of filters) {
    @Module({
      controllers: [Teapot],
      providers: [{ provide: APP_FILTER, useClass: filter }],
    })
    class FastifyApp {}
    const app = await NestFactory.create(FastifyApp, new FastifyAdapter(), quiet);
    await app.listen(0, "127.0.0.1");
    const res = await fetch(`${base(app)}/teapot`,
      { signal: AbortSignal.timeout(5_000) });
    console.log(`  ${label}: ${res.status} ${await res.text()}`);
    await app.close();
  }
}

// 5. Server CPU per request, and what the client sees.
@Controller("items") class Items {
  @Get(":id") one(): { id: string } { return { id: "42" }; }
}
@Module({ controllers: [Items] }) class ItemsApp {}

async function serve(kind: string): Promise<number> {
  if (kind === "http") {
    const server: Server = createServer((_req, res) => {
      const body = '{"id":"42"}';
      res.writeHead(200, { "content-type": "application/json",
        "content-length": body.length });
      res.end(body);
    });
    await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
    return (server.address() as AddressInfo).port;
  }
  const app = await NestFactory.create(ItemsApp, quiet);
  await app.listen(0, "127.0.0.1");
  return Number(base(app).split(":")[2]);
}
type Load = (url: string, o: { requests: number; concurrency: number }) =>
  Promise<{ throughput: number; requests: number }>;

async function measure(kind: string, loadRun: Load) {
  const child = spawn(process.execPath, [process.argv[1] as string, `server-${kind}`],
    { stdio: ["pipe", "pipe", "inherit"] });
  const lines = createInterface({ input: child.stdout });
  const next = (): Promise<number> =>
    new Promise((ok) => lines.once("line", (l) => ok(Number(l.split(" ")[1]))));
  const port = await next();
  const cpu = (): Promise<number> => { child.stdin.write("cpu\n"); return next(); };
  const url = `http://127.0.0.1:${port}/items/42`;
  await loadRun(url, { requests: 300, concurrency: 16 });
  const before = await cpu();
  const report = await loadRun(url, { requests: 3000, concurrency: 16 });
  const perRequest = ((await cpu()) - before) / report.requests;
  child.kill("SIGTERM");
  return { perRequest, throughput: report.throughput };
}

// 6. A dependency moved to devDependencies while the app still imports it.
function deps(): void {
  const root = path.resolve("acme-orders");
  const scratch = mkdtempSync(path.join(tmpdir(), "clinic-"));
  try {
    const pkg = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8")) as
      { dependencies: Record<string, string>; devDependencies: Record<string, string> };
    const name = "@nestjs/microservices";
    const { [name]: version = "", ...rest } = pkg.dependencies;
    const broken: typeof pkg = { dependencies: rest,
      devDependencies: { ...pkg.devDependencies, [name]: version } };
    const variants = { broken, fixed: pkg };
    const lock = JSON.parse(readFileSync(path.join(root, "package-lock.json"), "utf8")) as
      { packages: Record<string, typeof pkg> };
    const locks = { broken: structuredClone(lock), fixed: lock };
    locks.broken.packages[""] = variants.broken;
    for (const [label, json] of Object.entries(variants)) {
      const cwd = path.join(scratch, label);
      spawnSync("mkdir", ["-p", path.join(cwd, "api-nest")]);
      symlinkSync(path.join(root, "api-nest/src"), path.join(cwd, "api-nest/src"));
      writeFileSync(path.join(cwd, "package.json"), JSON.stringify(json));
      writeFileSync(path.join(cwd, "package-lock.json"),
        JSON.stringify(locks[label as "broken" | "fixed"]));
      const run = spawnSync(process.execPath, ["--test",
        path.join(root, "api-nest/test/production-deps.test.mts")],
      { cwd, encoding: "utf8" });
      const rows = run.stdout.split("\n").filter((l) =>
        /^(✔|✖) every package|^ℹ (pass|fail)|^\s+\+\s+'@nestjs/.test(l))
        .map((l) => l.replace(/ \([\d.]+ms\)$/, "").trim());
      console.log(`  ${label}:`);
      for (const r of new Set(rows)) console.log(`    ${r}`);
    }
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

if (mode === "details") await details();
else if (mode === "logs-draft") await logs(false);
else if (mode === "logs-fixed") await logs(true);
else if (mode === "owners-two") await owner(true);
else if (mode === "owners-one") await owner(false);
else if (mode === "fastify") await fastify();
else if (mode === "server-http" || mode === "server-nest") {
  console.log(`READY ${await serve(mode.slice(7))}`);
  createInterface({ input: process.stdin }).on("line", () => {
    const used = process.cpuUsage();
    console.log(`CPU ${used.user + used.system}`);
  });
} else {
  const child = (name: string): string => {
    const run = spawnSync(process.execPath, [process.argv[1] as string, name],
      { encoding: "utf8" });
    return run.stdout.trimEnd();
  };
  console.log("== 1. the details route without its catch, while draining");
  console.log(child("details"));
  console.log("== 2. bufferLogs: true");
  console.log(child("logs-draft"));
  console.log(child("logs-fixed"));
  console.log("== 3. two owners of SIGTERM, then one");
  for (const [label, name] of [["both", "owners-two"], ["coordinator alone",
    "owners-one"]] as const) {
    const { lines, status } = await signalled(name);
    const find = (p: string): string => lines.find((l) => l.startsWith(p)) ?? "";
    console.log(`  ${label}: ${find("listeners")}; ${find("hooks")}`);
    const steps = lines.includes("coordinator: step nest");
    const ends = label === "both" ? "code 0 or 1: "
      + String(/code=[01] signal=null/.test(status)) : status.replace(" signal=null", "");
    console.log(`    the coordinator ran its steps: ${steps}; ended by itself, ${ends}`);
  }
  console.log("== 4. an Express-form filter on Fastify");
  console.log(child("fastify"));
  console.log("== 5. client throughput against server CPU");
  const loadFile = pathToFileURL("acme-orders/server/bin/load.mts").href;
  const { loadRun } = (await import(loadFile)) as { loadRun: Load };
  const plain = await measure("http", loadRun);
  const nest = await measure("nest", loadRun);
  // Margins in the two saved runs of request-cost.mts: the throughput ratio of Nest on
  // Express over node:http is 1.29 and 1.32 (limit 1.5); the CPU ratio is 1.95 and 2.0
  // (limit 1.5). Nest on Fastify would sit at 1.45 and 1.50 and flip the second line.
  const ratio = nest.throughput / plain.throughput;
  console.log(`  client throughput of Nest within 1.5x of node:http: `
    + `${ratio > 1 / 1.5 && ratio < 1.5}`);
  console.log(`  server CPU per request of Nest above 1.5x node:http: `
    + `${nest.perRequest / plain.perRequest > 1.5}`);
  console.log("== 6. a dependency in devDependencies that the app imports");
  deps();
}
