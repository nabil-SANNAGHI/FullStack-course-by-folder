// file: examples/5.6/als-in-nest.mts
// ALS in Nest (Section 5.6.7): where the box is made and where it is filled. A middleware
// makes an empty box, a guard fills it once; an interceptor's run misses the filter.
import { AsyncLocalStorage } from "node:async_hooks";
import type { ArgumentsHost, CallHandler, CanActivate } from "@nestjs/common";
import type { ExceptionFilter, ExecutionContext, INestApplication } from "@nestjs/common";
import type { NestInterceptor, Type } from "@nestjs/common";
import type { MiddlewareConsumer, NestMiddleware, NestModule } from "@nestjs/common";
import { Catch, Controller, Get, Injectable, Module } from "@nestjs/common";
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR, NestFactory } from "@nestjs/core";
import type { NextFunction, Request, Response } from "express";
import { Observable } from "rxjs";

interface Box {
  tenant?: string;
}
const als = new AsyncLocalStorage<Box>();
const tenantOf = (req: Request): string => String(req.headers["x-tenant-id"] ?? "none");

// The context: read with peek (may be empty), fill once with resolve.
const ctx = {
  peek: (): string | undefined => als.getStore()?.tenant,
  resolve(tenant: string): void {
    const box = als.getStore();
    if (box === undefined) throw new Error("no box: the middleware did not run");
    if (box.tenant !== undefined) throw new Error(`already resolved as ${box.tenant}`);
    box.tenant = tenant;
  },
};

const seen: string[] = [];
const note = (where: string): void => void seen.push(`${where}=${ctx.peek() ?? "-"}`);

@Controller("t")
class Routes {
  @Get() async get(): Promise<string> {
    await new Promise((r) => setTimeout(r, 1));
    note("handler");
    return "ok";
  }
  @Get("boom") boom(): never {
    throw new Error("boom");
  }
}

@Catch()
class Filter implements ExceptionFilter {
  catch(_error: unknown, host: ArgumentsHost): void {
    note("filter");
    host.switchToHttp().getResponse<Response>().status(500).json({});
  }
}

@Injectable()
class TenantBox implements NestMiddleware {
  use(_req: Request, _res: Response, next: NextFunction): void {
    als.run({}, next); // an empty box for the whole request
  }
}

@Injectable()
class FillGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    ctx.resolve(tenantOf(context.switchToHttp().getRequest<Request>()));
    return true;
  }
}

@Injectable()
class RunInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const box = { tenant: tenantOf(context.switchToHttp().getRequest<Request>()) };
    return new Observable((sub) => als.run(box, () => next.handle().subscribe(sub)));
  }
}

const filter = { provide: APP_FILTER, useClass: Filter };

@Module({
  controllers: [Routes],
  providers: [filter, { provide: APP_INTERCEPTOR, useClass: RunInterceptor }],
})
class ByInterceptor {}

@Module({
  controllers: [Routes],
  providers: [filter, { provide: APP_GUARD, useClass: FillGuard }],
})
class ByGuard implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(TenantBox).forRoutes("{*splat}");
  }
}

async function visit(label: string, root: Type<unknown>, paths: string[]): Promise<void> {
  const app: INestApplication = await NestFactory.create(root, {
    logger: false,
    abortOnError: false,
  });
  try {
    await app.listen(0, "127.0.0.1");
    const port = (app.getHttpServer().address() as { port: number }).port;
    for (const path of paths) {
      seen.length = 0;
      const url = `http://127.0.0.1:${port}${path}`;
      const res = await fetch(url, {
        headers: { "x-tenant-id": "acme" },
        signal: AbortSignal.timeout(5000),
      });
      console.log(`${label} ${path.padEnd(9)} ${res.status} ${seen.join(" ")}`);
    }
  } finally {
    await app.close();
  }
}

await visit("interceptor run:", ByInterceptor, ["/t", "/t/boom"]);
await visit("middleware+guard:", ByGuard, ["/t", "/t/boom", "/nowhere"]);

const box: Box = {};
als.run(box, () => {
  ctx.resolve("acme");
  try {
    ctx.resolve("globex");
  } catch (error) {
    console.log(`second resolve: ${(error as Error).message}`);
  }
});

// Concurrency: a singleton reading the box against a singleton field written per request.
@Injectable()
class Shared {
  tenant = "unset"; // the bug: one field, every request writes it
}

@Controller("c")
class Racy {
  readonly shared: Shared;
  constructor(shared: Shared) {
    this.shared = shared;
  }
  @Get(":kind") async get(): Promise<{ box?: string; field: string }> {
    await new Promise((r) => setTimeout(r, Math.random() * 15));
    return { box: ctx.peek(), field: this.shared.tenant };
  }
}

@Injectable()
class BothGuard implements CanActivate {
  readonly shared: Shared;
  constructor(shared: Shared) {
    this.shared = shared;
  }
  canActivate(context: ExecutionContext): boolean {
    const tenant = tenantOf(context.switchToHttp().getRequest<Request>());
    ctx.resolve(tenant);
    this.shared.tenant = tenant;
    return true;
  }
}

@Module({
  controllers: [Racy],
  providers: [Shared, { provide: APP_GUARD, useClass: BothGuard }],
})
class Concurrent implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(TenantBox).forRoutes("{*splat}");
  }
}

{
  const app = await NestFactory.create(Concurrent, {
    logger: false,
    abortOnError: false,
  });
  try {
    await app.listen(0, "127.0.0.1");
    const port = (app.getHttpServer().address() as { port: number }).port;
    const jobs = Array.from({ length: 60 }, async (_, i) => {
      const tenant = i % 2 === 0 ? "acme" : "globex";
      const res = await fetch(`http://127.0.0.1:${port}/c/x`, {
        headers: { "x-tenant-id": tenant },
        signal: AbortSignal.timeout(5000),
      });
      const body = (await res.json()) as { box?: string; field: string };
      return { box: body.box === tenant, field: body.field === tenant };
    });
    const done = await Promise.all(jobs);
    const word = (n: number): string => (n === 60 ? "60 of 60" : "fewer than 60");
    console.log(`60 requests, 2 tenants: box ${word(done.filter((d) => d.box).length)}`);
    console.log(`  singleton field ${word(done.filter((d) => d.field).length)}`);
  } finally {
    await app.close();
  }
}
