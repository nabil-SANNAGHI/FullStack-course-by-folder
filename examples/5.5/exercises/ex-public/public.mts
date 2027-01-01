// file: examples/5.5/exercises/ex-public/public.mts
// Exercise: a guard that fails closed with @Public() (Sections 5.5.4, 5.5.5).
import { Controller, Get, Injectable, SetMetadata, UnauthorizedException }
  from "@nestjs/common";
import type { CanActivate, ExecutionContext } from "@nestjs/common";
import { Reflector } from "@nestjs/core";

export const IS_PUBLIC = "isPublic";
export const Public = (): MethodDecorator & ClassDecorator =>
  SetMetadata(IS_PUBLIC, true);
// The fixture tokens of acme-orders/api-nest/src/auth/stub-session.mts.
export const TOKENS: ReadonlySet<string> = new Set(["tok-ana", "tok-bo"]);

// 1. Fail closed. A route is open only when getAllAndOverride (handler first, then
//    class) finds IS_PUBLIC true. Every other request needs `Authorization: Bearer
//    <token>` with a token in TOKENS, else 401 with
//    { error: { code: "UNAUTHENTICATED" } }.
@Injectable()
export class Gate implements CanActivate {
  readonly reflector: Reflector;
  constructor(reflector: Reflector) {
    this.reflector = reflector;
  }
  canActivate(context: ExecutionContext): boolean {
    void this.reflector;
    void context;
    void UnauthorizedException;
    return true;
  }
}

// Given: the routes the check calls. The check binds Gate with APP_GUARD.
@Controller("shut")
export class Shut {
  @Get() get(): unknown {
    return { shut: true };
  }
}

@Public()
@Controller("open")
export class Open {
  @Get() get(): unknown {
    return { open: true };
  }
  @SetMetadata(IS_PUBLIC, false) @Get("closed") closed(): unknown {
    return { closed: true };
  }
}

@Controller("mixed")
export class Mixed {
  @Public() @Get("free") free(): unknown {
    return { free: true };
  }
  @Get("held") held(): unknown {
    return { held: true };
  }
}
