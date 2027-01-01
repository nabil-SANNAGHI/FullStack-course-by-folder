// file: examples/5.6/solutions/ex-principal/principal.mts
// Solution of examples/5.6/exercises/ex-principal/principal.mts.
import { Controller, Get, Inject, Injectable, Scope, UnauthorizedException }
  from "@nestjs/common";
import type { CanActivate, ExecutionContext } from "@nestjs/common";
import { REQUEST } from "@nestjs/core";
import type { Request } from "express";

export interface Principal {
  readonly tenantId: string;
}
export type Tagged = Request & { principal?: Principal };

@Injectable({ scope: Scope.REQUEST })
export class Who {
  readonly req: Tagged;
  constructor(@Inject(REQUEST) req: Tagged) {
    this.req = req;
  }
  tenantId(): string {
    const principal = this.req.principal;
    if (principal === undefined) throw new Error("no principal on this request");
    return principal.tenantId;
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
