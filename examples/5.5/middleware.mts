// file: examples/5.5/middleware.mts
import {
  ConsoleLogger, Controller, Get, Injectable, Module, RequestMethod,
} from "@nestjs/common";
import type { MiddlewareConsumer, NestMiddleware, NestModule } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";

type Next = () => void;
let ran = false;
const mark = (_req: IncomingMessage, _res: ServerResponse, next: Next): void => {
  ran = true;
  next();
};

@Injectable()
class Greeter {
  hello(): string {
    return "hi";
  }
}

@Injectable()
class GreetingMiddleware implements NestMiddleware {
  private readonly greeter: Greeter;
  constructor(greeter: Greeter) {
    this.greeter = greeter;
  }
  use(_req: IncomingMessage, res: ServerResponse, next: Next): void {
    res.setHeader("x-greeting", this.greeter.hello());
    next();
  }
}

@Controller()
class Orders {
  @Get("health")
  health(): string {
    return "ok";
  }
  @Get("orders/:ref")
  one(): string {
    return "one";
  }
}

type Bind = (consumer: MiddlewareConsumer) => void;
const binds: [string, Bind][] = [
  ['forRoutes("{*splat}")', (c) => void c.apply(mark).forRoutes("{*splat}")],
  ["forRoutes(Orders)", (c) => void c.apply(mark).forRoutes(Orders)],
  ["forRoutes({ health, POST })", (c) =>
    void c.apply(mark).forRoutes({ path: "health", method: RequestMethod.POST })],
  ['exclude("health")', (c) =>
    void c.apply(mark).exclude("health").forRoutes("{*splat}")],
];
const requests: [string, string][] = [
  ["GET", "/health"], ["GET", "/nowhere"], ["POST", "/health"],
];

// Nest's own ConsoleLogger, except that it prints nothing and counts its warnings.
class CountingLogger extends ConsoleLogger {
  warnings = 0;
  override log(): void {}
  override warn(): void {
    this.warnings++;
  }
}

async function run(configure: Bind, extra: unknown[] = [], logger?: CountingLogger) {
  @Module({ controllers: [Orders], providers: [Greeter, ...(extra as never[])] })
  class AppModule implements NestModule {
    configure(consumer: MiddlewareConsumer): void {
      configure(consumer);
    }
  }
  const app = await NestFactory.create(AppModule,
    { logger: logger ?? false, abortOnError: false });
  await app.listen(0, "127.0.0.1");
  const { port } = app.getHttpServer().address() as AddressInfo;
  return { app, base: `http://127.0.0.1:${port}` };
}

for (const [label, bind] of binds) {
  const { app, base } = await run(bind);
  try {
    console.log(label);
    for (const [method, path] of requests) {
      ran = false;
      const res = await fetch(base + path, { method, signal: AbortSignal.timeout(2000) });
      console.log(`  ${method} ${path} ${res.status} ${ran ? "ran" : "skipped"}`);
    }
  } finally {
    await app.close();
  }
}

const { app, base } = await run(
  (c) => void c.apply(GreetingMiddleware).forRoutes("{*splat}"), [GreetingMiddleware]);
try {
  const res = await fetch(`${base}/health`, { signal: AbortSignal.timeout(2000) });
  console.log(`class middleware, x-greeting: ${res.headers.get("x-greeting")}`);
} finally {
  await app.close();
}

for (const path of ["*", "{*splat}"]) {
  const logger = new CountingLogger();
  const { app, base } = await run((c) => void c.apply(mark).forRoutes(path), [], logger);
  try {
    ran = false;
    const res = await fetch(`${base}/health`, { signal: AbortSignal.timeout(2000) });
    console.log(`forRoutes("${path}"), counting ConsoleLogger: GET /health ${res.status}`,
      `${ran ? "ran" : "skipped"}, ${logger.warnings} warnings`);
  } finally {
    await app.close();
  }
}
