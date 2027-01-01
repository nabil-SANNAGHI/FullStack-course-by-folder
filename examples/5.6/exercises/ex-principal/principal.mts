// file: examples/5.6/exercises/ex-principal/principal.mts
// Exercise: a request-scoped provider that reads the principal lazily (Section 5.6.5).
import { Controller, Get, Inject, Injectable, Scope, UnauthorizedException }
  from "@nestjs/common";
import type { CanActivate, ExecutionContext } from "@nestjs/common";
import { REQUEST } from "@nestjs/core";
import type { Request } from "express";

export interface Principal {
  readonly tenantId: string;
}
export type Tagged = Request & { principal?: Principal };

// 1. The constructor runs before the guard (Section 5.6.5), so `req.principal` is not
//    there yet. Keep the request and read the principal inside `tenantId()`, at call
//    time; with no principal, throw an Error whose message is
//    `no principal on this request`.
@Injectable({ scope: Scope.REQUEST })
export class Who {
  readonly seen: string;
  constructor(@Inject(REQUEST) req: Tagged) {
    this.seen = req.principal?.tenantId ?? "";
  }
  tenantId(): string {
    return this.seen;
  }
}

// Given: the stub tokens, the guard that fills `req.principal` (bind it with APP_GUARD)
// and the route the check calls.
const TOKENS = new Map<string, Principal>([
  ["tok-ana", { tenantId: "t-acme" }],
  ["tok-gus", { tenantId: "t-globex" }],
]);

@Injectable()
export class Gate implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Tagged>();
    const principal = TOKENS.get((req.headers.authorization ?? "").slice(7));
    if (principal === undefined) throw new UnauthorizedException();
    req.principal = principal;
    return true;
  }
}

@Controller("me")
export class Me {
  readonly who: Who;
  constructor(who: Who) {
    this.who = who;
  }
  @Get() get(): { tenant: string } {
    return { tenant: this.who.tenantId() };
  }
}
