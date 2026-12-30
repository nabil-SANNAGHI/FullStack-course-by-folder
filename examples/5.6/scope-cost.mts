// file: examples/5.6/scope-cost.mts
// What Scope.REQUEST costs (Section 5.6.6): objects built per request (a count, the same
// every run) and the order of the median time per request (an order, never a duration).
import { AsyncLocalStorage } from "node:async_hooks";
import type { MiddlewareConsumer, NestModule, Provider, Type } from "@nestjs/common";
import { Controller, Get, Inject, Injectable, Module, Scope } from "@nestjs/common";
import type { INestApplication } from "@nestjs/common";
import { NestFactory, REQUEST } from "@nestjs/core";
import type { NextFunction, Request, Response } from "express";

interface Who {
  who(): string;
}
const box = new AsyncLocalStorage<{ tenant: string }>();
let built = 0;
const tenantOf = (req: Request): string => String(req.headers["x-tenant-id"] ?? "none");

@Injectable()
class AlsReader implements Who {
  who(): string {
    return box.getStore()?.tenant ?? "-";
  }
}

@Injectable({ scope: Scope.REQUEST })
class Scoped implements Who {
  readonly tenant: string;
  constructor(@Inject(REQUEST) req: Request) {
    built++;
    this.tenant = tenantOf(req);
  }
  who(): string {
    return this.tenant;
  }
}

// `depth` singleton-looking classes above Scoped: each one is rebuilt per request.
function chain(depth: number): { top: Type<Who>; all: Provider[] } {
  let below: Type<Who> = Scoped;
  const all: Provider[] = [Scoped];
  for (let i = 0; i < depth; i++) {
    const inner = below;
    @Injectable()
    class Link implements Who {
      readonly inner: Who;
      constructor(@Inject(inner) next: Who) {
        built++;
        this.inner = next;
      }
      who(): string {
        return this.inner.who();
      }
    }
    below = Link;
    all.push(Link);
  }
  return { top: below, all };
}

function variant(name: string): Type<unknown> {
  if (name === "baseline") {
    @Controller("w")
    class Plain {
      @Get() get(): string {
        return "x";
      }
    }
    @Module({ controllers: [Plain] })
    class Root {}
    return Root;
  }
  if (name === "als") {
    @Controller("w")
    class Reader {
      readonly reader: AlsReader;
      constructor(reader: AlsReader) {
        this.reader = reader;
      }
      @Get() get(): string {
        return this.reader.who();
      }
    }
    @Module({ controllers: [Reader], providers: [AlsReader] })
    class Root implements NestModule {
      configure(consumer: MiddlewareConsumer): void {
        const fill = (req: Request, _res: Response, next: NextFunction): void =>
          box.run({ tenant: tenantOf(req) }, next);
        consumer.apply(fill).forRoutes("{*splat}");
      }
    }
    return Root;
  }
  const { top, all } = chain(Number(name.split("-")[1]));
  @Controller("w")
  class Deep {
    readonly top: Who;
    constructor(@Inject(top) top_: Who) {
      built++;
      this.top = top_;
    }
    @Get() get(): string {
      return this.top.who();
    }
  }
  @Module({ controllers: [Deep], providers: all })
  class Root {}
  return Root;
}

const names = ["baseline", "als", "request-1", "request-5", "request-20"];
const ROUNDS = 5;
const REQUESTS = 600;

interface Open {
  app: INestApplication;
  url: string;
}

async function open(root: Type<unknown>): Promise<Open> {
  const app = await NestFactory.create(root, { logger: false, abortOnError: false });
  await app.listen(0, "127.0.0.1");
  const address = app.getHttpServer().address() as { port: number };
  return { app, url: `http://127.0.0.1:${address.port}/w` };
}

const call = async (url: string): Promise<string> =>
  (await fetch(url, { headers: { "x-tenant-id": "t1" } })).text();

console.log("objects built per request (50 requests, after boot):");
for (const name of names) {
  const { app, url } = await open(variant(name));
  built = 0;
  for (let i = 0; i < 50; i++) await call(url);
  console.log(`  ${name.padEnd(11)} ${built / 50}`);
  await app.close();
}

const medians = new Map<string, number[]>(names.map((n) => [n, []]));
for (let round = 0; round < ROUNDS; round++) {
  const order = round % 2 === 0 ? names : [...names].reverse();
  for (const name of order) {
    const { app, url } = await open(variant(name));
    for (let i = 0; i < 200; i++) await call(url);
    const start = performance.now();
    for (let i = 0; i < REQUESTS; i++) await call(url);
    medians.get(name)?.push((performance.now() - start) / REQUESTS);
    await app.close();
  }
}
const at = (name: string, round: number): number => medians.get(name)?.[round] ?? NaN;
const median = (name: string): number =>
  [...(medians.get(name) ?? [])].sort((a, b) => a - b)[Math.floor(ROUNDS / 2)] ?? NaN;
const ranked = [...names].sort((a, b) => median(a) - median(b));
console.log(`order of the median, fastest first: ${ranked.join(" < ")}`);
const rounds = Array.from({ length: ROUNDS }, (_, r) => r);
const wins = (a: string, b: string): number =>
  rounds.filter((r) => at(a, r) < at(b, r)).length;
console.log(`rounds (of ${ROUNDS}) where baseline beat als: ${wins("baseline", "als")}`);
console.log(`rounds where request-1 beat request-5: ${wins("request-1", "request-5")}`);
console.log(`rounds where request-5 beat request-20: ${wins("request-5", "request-20")}`);
console.log(`rounds where als beat request-1: ${wins("als", "request-1")}`);
