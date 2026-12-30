// file: acme-orders/api-nest/src/auth/bearer.guard.mts
// A guard that fails closed (Section 5.5.4): every route needs a known stub token unless
// it says @Public(), and @Roles([...]) narrows who may call. One code for every missing
// or unknown token, so a caller learns nothing about which tokens exist.
import { ForbiddenException, Injectable, UnauthorizedException } from "@nestjs/common";
import type { CanActivate, ExecutionContext } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import type { Request } from "express";
import { IS_PUBLIC, Roles } from "./metadata.mts";
import { STUB_TOKENS } from "./stub-session.mts";
import type { Session } from "./stub-session.mts";

export type GuardedRequest = Request & { principal?: Session };

const PREFIX = "Bearer ";

@Injectable()
export class BearerGuard implements CanActivate {
  readonly reflector: Reflector;

  constructor(reflector: Reflector) {
    this.reflector = reflector;
  }

  canActivate(context: ExecutionContext): boolean {
    const where = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<boolean | undefined>(IS_PUBLIC, where)) {
      return true;
    }
    const request = context.switchToHttp().getRequest<GuardedRequest>();
    const header = request.headers.authorization ?? "";
    const token = header.startsWith(PREFIX) ? header.slice(PREFIX.length) : "";
    const session = STUB_TOKENS.get(token);
    if (session === undefined) {
      throw new UnauthorizedException({ error: { code: "UNAUTHENTICATED" } });
    }
    const roles = this.reflector.getAllAndOverride(Roles, where);
    if (roles !== undefined && !roles.includes(session.role)) {
      throw new ForbiddenException({ error: { code: "FORBIDDEN" } });
    }
    request.principal = session;
    return true;
  }
}
