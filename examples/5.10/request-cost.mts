// file: examples/5.10/request-cost.mts
// What one request costs (Section 5.10.6). The same route, GET /items/42 -> {"id":"42"},
// is served seven ways: node:http, Express, Fastify, and Nest on Express and on Fastify,
// each bare and with a pipeline of 2 guards, 3 interceptors and 1 pipe that do nothing.
// Each server is a child process (this compiled file, run with the argument "server"), so
// the server and the load generator do not share an event loop. The parent runs
// acme-orders/server/bin/load.mts (Section 4.9.12) against it and asks the child for its
// own CPU time (process.cpuUsage, user plus system) before and after the measured run.
// The output has only what never varies. The numbers go to the file named by SAMPLES
// (two saved runs, quoted through examples/5.10/samples.mjs). Port 0; nothing printed.
import "reflect-metadata";
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import type { Server } from "node:http";
import { createInterface } from "node:readline";
import { appendFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { Controller, Get, Injectable, Module, Param } from "@nestjs/common";
import type {
  CallHandler, CanActivate, ExecutionContext, NestInterceptor, PipeTransform,
} from "@nestjs/common";
import { APP_GUARD, APP_INTERCEPTOR, APP_PIPE, NestFactory } from "@nestjs/core";
import { ExpressAdapter } from "@nestjs/platform-express";
import { FastifyAdapter } from "@nestjs/platform-fastify";
import express from "express";
import Fastify from "fastify";
import { map, tap } from "rxjs";
import type { AddressInfo } from "node:net";

const CONFIGS = [
  "node:http", "express", "fastify",
  "nest+express", "nest+express+pipeline", "nest+fastify", "nest+fastify+pipeline",
] as const;

// The pipeline: every element does nothing, so what it costs is the machinery itself.
@Injectable() class AllowAll implements CanActivate {
  canActivate(): boolean { return true; }
}
@Injectable() class AllowHttp implements CanActivate {
  canActivate(context: ExecutionContext): boolean { return context.getType() === "http"; }
}
@Injectable() class Pass implements NestInterceptor {
  intercept(_c: ExecutionContext, next: CallHandler) { return next.handle(); }
}
@Injectable() class Mapped implements NestInterceptor {
  intercept(_c: ExecutionContext, next: CallHandler) {
    return next.handle().pipe(map((value: unknown) => value));
  }
}
@Injectable() class Tapped implements NestInterceptor {
  intercept(_c: ExecutionContext, next: CallHandler) {
    return next.handle().pipe(tap(() => undefined));
  }
}
@Injectable() class Identity implements PipeTransform {
  transform(value: unknown): unknown { return value; }
}
const guards = [AllowAll, AllowHttp];
const interceptors = [Pass, Mapped, Tapped];
const pipes = [Identity];

@Controller("items")
class Items {
  @Get(":id") one(@Param("id") id: string): { id: string } { return { id }; }
}
@Module({ controllers: [Items] }) class Bare {}
@Module({
  controllers: [Items],
  providers: [
    ...guards.map((useClass) => ({ provide: APP_GUARD, useClass })),
    ...interceptors.map((useClass) => ({ provide: APP_INTERCEPTOR, useClass })),
    ...pipes.map((useClass) => ({ provide: APP_PIPE, useClass })),
  ],
})
class Piped {}

const idOf = (url = ""): string => url.split("/")[2] ?? "";
const portOf = (server: Server): number => (server.address() as AddressInfo).port;
const listening = (server: Server): Promise<number> =>
  new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve(portOf(server))));

async function serve(config: string): Promise<number> {
  if (config === "node:http") {
    return listening(createServer((req, res) => {
      const body = JSON.stringify({ id: idOf(req.url) });
      res.writeHead(200, {
        "content-type": "application/json; charset=utf-8",
        "content-length": Buffer.byteLength(body),
      });
      res.end(body);
    }));
  }
  if (config === "express") {
    const app = express();
    app.get("/items/:id", (req, res) => void res.json({ id: req.params["id"] }));
    return listening(createServer(app));
  }
  if (config === "fastify") {
    const app = Fastify();
    app.get("/items/:id", async (req) => ({ id: (req.params as { id: string }).id }));
    await app.listen({ port: 0, host: "127.0.0.1" });
    return portOf(app.server);
  }
  const options = { logger: false, abortOnError: false } as const;
  const module = config.endsWith("+pipeline") ? Piped : Bare;
  const app = config.startsWith("nest+express")
    ? await NestFactory.create(module, new ExpressAdapter(), options)
    : await NestFactory.create(module, new FastifyAdapter(), options);
  await app.listen(0, "127.0.0.1");
  return portOf(app.getHttpServer() as Server);
}

interface Report { requests: number; failed: number; throughput: number;
  p50: number; p95: number; p99: number }
type Options = { requests: number; concurrency: number };
type Load = (url: string, options: Options) => Promise<Report>;

if (process.argv[2] === "server") {
  process.stdout.write(`READY ${await serve(process.argv[3] as string)}\n`);
  createInterface({ input: process.stdin }).on("line", () => {
    const used = process.cpuUsage();
    process.stdout.write(`CPU ${used.user + used.system}\n`);
  });
} else {
  const loadFile = pathToFileURL("acme-orders/server/bin/load.mts").href;
  const { loadRun } = (await import(loadFile)) as { loadRun: Load };
  const samples = process.env["SAMPLES"];
  console.log(`pipeline: ${guards.length} guards, ${interceptors.length} ` +
    `interceptors, ${pipes.length} pipe`);
  for (const config of CONFIGS) {
    const child = spawn(process.execPath, [process.argv[1] as string, "server", config],
      { stdio: ["pipe", "pipe", "inherit"] });
    const exited = new Promise<void>((resolve) => child.on("exit", () => resolve()));
    const lines = createInterface({ input: child.stdout });
    const port = await new Promise<number>((resolve) =>
      lines.once("line", (line) => resolve(Number(line.slice(6)))));
    const cpu = (): Promise<number> => new Promise((resolve) => {
      lines.once("line", (line) => resolve(Number(line.slice(4))));
      child.stdin.write("cpu\n");
    });
    const url = `http://127.0.0.1:${port}/items/42`;
    const probe = await fetch(url, { signal: AbortSignal.timeout(5000) });
    const body = await probe.text();
    await loadRun(url, { requests: 300, concurrency: 16 }); // warm-up: JIT and sockets
    const before = await cpu();
    const report = await loadRun(url, { requests: 3000, concurrency: 16 });
    const after = await cpu();
    child.kill("SIGTERM");
    await exited;
    const perRequest = Math.round((after - before) / report.requests);
    const ordered = report.p50 <= report.p95 && report.p95 <= report.p99;
    const shape = ordered && perRequest > 0 ? "ok" : "BAD";
    console.log(`${config}: ${probe.status} ${body}; ${report.requests} requests, ` +
      `${report.failed} failed, shape ${shape}`);
    if (samples !== undefined) {
      appendFileSync(samples,
        `${config}: server CPU ${perRequest} us/request, ` +
        `client throughput ${report.throughput}/s\n`);
    }
  }
}
