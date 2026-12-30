// file: acme-orders/api-nest/src/tenant/tenant-context.mts
// Which tenant this request belongs to, readable anywhere the request reaches without
// being passed along (Section 4.6.7's AsyncLocalStorage). A middleware makes an EMPTY
// box for the request; the tenant guard fills it once, from the verified principal.
import { AsyncLocalStorage } from "node:async_hooks";
import { Injectable } from "@nestjs/common";
import type { NestMiddleware } from "@nestjs/common";
import type { NextFunction, Request, Response } from "express";

export class TenantNotResolvedError extends Error {
  constructor() {
    super("no tenant was resolved for this request");
    this.name = "TenantNotResolvedError";
  }
}

interface Box {
  id: string | undefined;
}

@Injectable()
export class TenantContext {
  readonly storage = new AsyncLocalStorage<Box>();

  run<T>(fn: () => T): T {
    return this.storage.run({ id: undefined }, fn);
  }

  // Once per request: a second call is a bug, not a change of tenant.
  resolve(id: string): void {
    const box = this.storage.getStore();
    if (box === undefined) throw new Error("no tenant box: the middleware did not run");
    if (box.id !== undefined) throw new Error("the tenant is already resolved");
    box.id = id;
  }

  // For a log row: the tenant, or undefined before the guard and on a public route.
  peek(): string | undefined {
    return this.storage.getStore()?.id;
  }

  // For data access: fails closed, so a path with no tenant reads no tenant's data.
  current(): string {
    const id = this.peek();
    if (id === undefined) throw new TenantNotResolvedError();
    return id;
  }
}

@Injectable()
export class TenantBox implements NestMiddleware {
  readonly context: TenantContext;

  constructor(context: TenantContext) {
    this.context = context;
  }

  use(_req: Request, _res: Response, next: NextFunction): void {
    this.context.run(next);
  }
}
