// file: examples/5.5/solutions/ex-public/public.mts
// Solution of examples/5.5/exercises/ex-public/public.mts.
import { Controller, Get, Injectable, SetMetadata, UnauthorizedException }
  from "@nestjs/common";
import type { CanActivate, ExecutionContext } from "@nestjs/common";
import { Reflector } from "@nestjs/core";

export const IS_PUBLIC = "isPublic";
export const Public = (): MethodDecorator & ClassDecorator =>
  SetMetadata(IS_PUBLIC, true);
// The fixture tokens of acme-orders/api-nest/src/auth/stub-session.mts.
export const TOKENS: ReadonlySet<string> = new Set(["tok-ana", "tok-bo"]);

@Injectable()
export class Gate implements CanActivate {
  readonly reflector: Reflector;
  constructor(reflector: Reflector) {
    this.reflector = reflector;
  }
  canActivate(context: ExecutionContext): boolean {
    const where = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<boolean | undefined>(IS_PUBLIC, where)) {
      return true;
    }
    const request = context.switchToHttp().getRequest<{
      headers: Record<string, string | undefined>;
    }>();
    const header = request.headers["authorization"] ?? "";
    const token = header.startsWith("Bearer ") ? header.slice("Bearer ".length) : "";
    if (!TOKENS.has(token)) {
      throw new UnauthorizedException({ error: { code: "UNAUTHENTICATED" } });
    }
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
