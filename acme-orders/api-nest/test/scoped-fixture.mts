// file: acme-orders/api-nest/test/scoped-fixture.mts
// The other way to know the tenant (Section 5.6.5): a provider with Scope.REQUEST that
// reads request.principal. Test fixture, not production code (the lab keeps the tenant
// in AsyncLocalStorage, Section 5.6.7). Shared by scoped-variant.test.mts and by
// serve-variant.mts, which measures it (examples/5.6/lab-b-scope-cost.mts).
// Every constructor counts itself: what Nest builds per request is the cost.
import type { CallHandler, CanActivate, ExecutionContext } from "@nestjs/common";
import type { NestInterceptor, Provider, Type } from "@nestjs/common";
import { Controller, Get, Inject, Injectable, Scope } from "@nestjs/common";
import { APP_GUARD, APP_INTERCEPTOR, REQUEST } from "@nestjs/core";
import type { Observable } from "rxjs";
import type { GuardedRequest } from "../src/auth/bearer.guard.mts";
import { Public } from "../src/auth/metadata.mts";

export const built = { tenant: 0, links: 0, guard: 0, interceptor: 0, controller: 0,
  unrelated: 0 };
export const seen: Array<string | undefined> = []; // what the guard saw, in order

export interface Who {
  readonly id: string | undefined;
}

@Injectable({ scope: Scope.REQUEST })
export class ScopedTenant implements Who {
  readonly request: GuardedRequest;
  constructor(@Inject(REQUEST) request: GuardedRequest) {
    built.tenant += 1;
    this.request = request; // not request.principal: the guards have not run yet
  }
  get id(): string | undefined {
    return this.request.principal?.tenantId; // read when asked, after the guards
  }
}

// `links` plain-looking classes above ScopedTenant: each one is rebuilt per request too.
export function chain(links: number): { top: Type<Who>; providers: Provider[] } {
  let top: Type<Who> = ScopedTenant;
  const providers: Provider[] = [ScopedTenant];
  for (let i = 0; i < links; i++) {
    const below = top;
    @Injectable()
    class Link implements Who {
      readonly below: Who;
      constructor(@Inject(below) next: Who) {
        built.links += 1;
        this.below = next;
      }
      get id(): string | undefined {
        return this.below.id;
      }
    }
    top = Link;
    providers.push(Link);
  }
  return { top, providers };
}

// A global guard and interceptor that depend on the chain. With `scope` DEFAULT Nest
// refuses to boot; with Scope.REQUEST it boots and rebuilds every controller.
export function enhancers(scope: Scope, top: Type<Who>): Provider[] {
  @Injectable({ scope })
  class Guard implements CanActivate {
    readonly tenant: Who;
    constructor(@Inject(top) tenant: Who) {
      built.guard += 1;
      this.tenant = tenant;
    }
    canActivate(_context: ExecutionContext): boolean {
      seen.push(this.tenant.id);
      return true;
    }
  }
  @Injectable({ scope })
  class Interceptor implements NestInterceptor {
    readonly tenant: Who;
    constructor(@Inject(top) tenant: Who) {
      built.interceptor += 1;
      this.tenant = tenant;
    }
    intercept(_context: ExecutionContext, next: CallHandler): Observable<unknown> {
      return next.handle();
    }
  }
  return [
    { provide: APP_GUARD, useClass: Guard },
    { provide: APP_INTERCEPTOR, useClass: Interceptor },
  ];
}

@Controller("scoped")
export class ScopedController {
  readonly tenant: ScopedTenant;
  constructor(tenant: ScopedTenant) {
    built.controller += 1;
    this.tenant = tenant;
  }
  @Get() mine(): { tenant: string | undefined } {
    return { tenant: this.tenant.id };
  }
}

// Does not use the tenant at all, yet is built per request once an enhancer is scoped.
@Controller("unrelated")
export class UnrelatedController {
  constructor() {
    built.unrelated += 1;
  }
  @Get() hello(): { hello: string } {
    return { hello: "world" };
  }
  @Public() @Get("open") open(): { open: boolean } {
    return { open: true }; // no token: the tenant is not known here
  }
}

export function resetCounts(): void {
  for (const key of Object.keys(built) as Array<keyof typeof built>) built[key] = 0;
  seen.length = 0;
}
