// file: examples/5.6/resolving-the-tenant.mts
// Resolving the tenant (Section 5.6.8): the verified principal decides, a header may only
// agree. Stub tokens are fixtures, never credentials. Compare a middleware that trusts
// the header with a guard that reads the principal.
import { AsyncLocalStorage } from "node:async_hooks";
import type { CanActivate, ExecutionContext, INestApplication } from "@nestjs/common";
import type { Type } from "@nestjs/common";
import type { MiddlewareConsumer, NestMiddleware, NestModule } from "@nestjs/common";
import { Controller, ForbiddenException, Get, Injectable, Module } from "@nestjs/common";
import { UnauthorizedException } from "@nestjs/common";
import { APP_GUARD, NestFactory } from "@nestjs/core";
import type { NextFunction, Request, Response } from "express";

interface Principal {
  tenantId: string;
}
type Guarded = Request & { principal?: Principal };

const TOKENS = new Map<string, Principal>([
  ["tok-ana", { tenantId: "t-acme" }],
  ["tok-gus", { tenantId: "t-globex" }],
  ["tok-old", { tenantId: "t-closed" }], // a tenant the registry no longer lists
]);
const REGISTRY = new Set(["t-acme", "t-globex"]);

const box = new AsyncLocalStorage<{ id?: string }>();
const peek = (): string | undefined => box.getStore()?.id;

@Injectable()
class TenantBox implements NestMiddleware {
  use(_req: Request, _res: Response, next: NextFunction): void {
    box.run({}, next); // empty box (Section 5.6.7); the guard fills it
  }
}

@Injectable()
class BearerGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Guarded>();
    const principal = TOKENS.get((req.headers.authorization ?? "").slice(7));
    if (principal === undefined) throw new UnauthorizedException("UNAUTHENTICATED");
    req.principal = principal;
    return true;
  }
}

@Injectable()
class TenantGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Guarded>();
    const tenant = req.principal?.tenantId;
    if (tenant === undefined) throw new UnauthorizedException("UNAUTHENTICATED");
    if (!REGISTRY.has(tenant)) throw new ForbiddenException("TENANT_DISABLED");
    const claim = req.headers["x-tenant-id"];
    if (claim !== undefined && claim !== tenant) {
      throw new ForbiddenException("TENANT_MISMATCH"); // a claim may only agree
    }
    const store = box.getStore();
    if (store === undefined) throw new Error("no box: the middleware did not run");
    store.id = tenant;
    return true;
  }
}

@Controller("o")
class Orders {
  @Get() list(): string {
    const id = peek();
    if (id === undefined) throw new Error("no tenant was resolved");
    return `orders of ${id}`;
  }
}

@Module({
  controllers: [Orders],
  providers: [
    BearerGuard,
    TenantGuard,
    { provide: APP_GUARD, useExisting: BearerGuard },
    { provide: APP_GUARD, useExisting: TenantGuard },
  ],
})
class Strong implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(TenantBox).forRoutes("{*splat}");
  }
}

// The weak version: the middleware believes the header.
@Injectable()
class HeaderBox implements NestMiddleware {
  use(req: Request, _res: Response, next: NextFunction): void {
    box.run({ id: String(req.headers["x-tenant-id"] ?? "none") }, next);
  }
}

@Module({
  controllers: [Orders],
  providers: [BearerGuard, { provide: APP_GUARD, useExisting: BearerGuard }],
})
class Weak implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(HeaderBox).forRoutes("{*splat}");
  }
}

type Row = [token: string, path: string, claim?: string];

async function table(root: Type<unknown>, rows: Row[]): Promise<void> {
  const app: INestApplication = await NestFactory.create(root, {
    logger: false,
    abortOnError: false,
  });
  try {
    await app.listen(0, "127.0.0.1");
    const port = (app.getHttpServer().address() as { port: number }).port;
    for (const [token, path, claim] of rows) {
      const headers: Record<string, string> = {};
      if (token !== "") headers.authorization = `Bearer ${token}`;
      if (claim !== undefined) headers["x-tenant-id"] = claim;
      const res = await fetch(`http://127.0.0.1:${port}${path}`, {
        headers,
        signal: AbortSignal.timeout(5000),
      });
      const body = await res.text();
      const text = res.ok ? body : (JSON.parse(body) as { message: string }).message;
      const label = `${token || "no token"} ${path} ${claim ?? ""}`.trim();
      console.log(`${label.padEnd(30)} ${res.status} ${text}`);
    }
  } finally {
    await app.close();
  }
}

console.log("guard (principal decides):");
await table(Strong, [
  ["tok-ana", "/o"],
  ["tok-gus", "/o"],
  ["tok-ana", "/o", "t-acme"],
  ["tok-ana", "/o", "t-globex"],
  ["tok-old", "/o"],
  ["", "/o"],
]);
console.log("middleware trusting the header:");
await table(Weak, [["tok-ana", "/o", "t-globex"]]);
