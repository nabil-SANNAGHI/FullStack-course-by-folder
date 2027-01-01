// file: examples/5.6/request-context.mts
// Scope.REQUEST in Nest: what is built per request, the boot error of a global guard
// that needs a request-scoped provider, and when such a provider is built.
import type { CallHandler, CanActivate, ExecutionContext } from "@nestjs/common";
import type { NestInterceptor } from "@nestjs/common";
import { Controller, Get, Inject, Injectable, Module, Scope } from "@nestjs/common";
import type { INestApplication, Type } from "@nestjs/common";
import { APP_GUARD, APP_INTERCEPTOR, NestFactory, REQUEST } from "@nestjs/core";
import type { Request } from "express";
import type { Observable } from "rxjs";

type Tagged = Request & { who?: string };
const made: Record<string, number> = {};
const bump = (name: string): void => {
  made[name] = (made[name] ?? 0) + 1;
};
const counts = (): string => {
  const text = Object.entries(made).map(([k, v]) => `${k}=${v}`).join(" ");
  for (const key of Object.keys(made)) delete made[key];
  return text === "" ? "(none)" : text;
};

@Injectable({ scope: Scope.REQUEST })
class Tenant {
  readonly id: string;
  constructor(@Inject(REQUEST) req: Request) {
    bump("Tenant");
    this.id = String(req.headers["x-tenant-id"] ?? "none");
  }
}

@Injectable()
class Repo {
  readonly tenant: Tenant;
  constructor(tenant: Tenant) {
    bump("Repo");
    this.tenant = tenant;
  }
}

@Injectable()
class Unrelated {
  constructor() {
    bump("Unrelated");
  }
}

@Controller("deep")
class Deep {
  readonly repo: Repo;
  constructor(repo: Repo) {
    bump("Deep");
    this.repo = repo;
  }
  @Get() get(): string {
    return this.repo.tenant.id;
  }
}

@Controller("plain")
class Plain {
  constructor(_unrelated: Unrelated) {
    bump("Plain");
  }
  @Get() get(): string {
    return "plain";
  }
}

interface Running {
  app: INestApplication;
  url: string;
}

async function start(root: Type<unknown>): Promise<Running> {
  const app = await NestFactory.create(root, { logger: false, abortOnError: false });
  await app.listen(0, "127.0.0.1");
  const address = app.getHttpServer().address() as { port: number };
  return { app, url: `http://127.0.0.1:${address.port}` };
}

// Folds a long message at spaces so that a printed line fits the page (width 70).
function fold(text: string): string {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    if (line !== "" && line.length + word.length >= 70) {
      lines.push(line);
      line = "";
    }
    line = line === "" ? word : `${line} ${word}`;
  }
  return [...lines, line].join("\n  ");
}

const get = (url: string, tenant = "t1"): Promise<Response> =>
  fetch(url, { headers: { "x-tenant-id": tenant } });

@Module({ controllers: [Deep, Plain], providers: [Tenant, Repo, Unrelated] })
class Basic {}

{
  const { app, url } = await start(Basic);
  console.log(`A boot: ${counts()}`);
  for (const t of ["t1", "t2", "t3"]) await get(`${url}/deep`, t);
  console.log(`A 3 x /deep: ${counts()}`);
  for (let i = 0; i < 3; i++) await get(`${url}/plain`);
  console.log(`A 3 x /plain: ${counts()}`);
  await app.close();
}

@Injectable()
class TenantGuard implements CanActivate {
  readonly tenant: Tenant;
  constructor(tenant: Tenant) {
    this.tenant = tenant;
  }
  canActivate(): boolean {
    return this.tenant.id !== "deny";
  }
}

try {
  @Module({
    controllers: [Plain],
    providers: [Tenant, Unrelated, { provide: APP_GUARD, useClass: TenantGuard }],
  })
  class Bad {}
  await start(Bad);
  console.log("B booted");
} catch (error) {
  const text = error instanceof Error ? error.message : String(error);
  const message = text.split("\n")[0] ?? "";
  console.log(`B default scope: ${fold(message)}`);
}

@Injectable({ scope: Scope.REQUEST })
class ScopedGuard extends TenantGuard {}

@Injectable({ scope: Scope.REQUEST })
class ScopedInterceptor implements NestInterceptor {
  constructor(_tenant: Tenant) {
    bump("Interceptor");
  }
  intercept(_context: ExecutionContext, next: CallHandler): Observable<unknown> {
    return next.handle();
  }
}

{
  @Module({
    controllers: [Plain],
    providers: [
      Tenant,
      Unrelated,
      { provide: APP_GUARD, useClass: ScopedGuard },
      { provide: APP_INTERCEPTOR, useClass: ScopedInterceptor },
    ],
  })
  class Spread {}
  const { app, url } = await start(Spread);
  counts();
  const codes = [(await get(`${url}/plain`)).status, (await get(`${url}/plain`)).status];
  console.log(`B both enhancers scoped: ${codes.join(" ")}, built ${counts()}`);
  await app.close();
}

{
  const steps: string[] = [];
  @Injectable({ scope: Scope.REQUEST })
  class Late {
    readonly req: Tagged;
    constructor(@Inject(REQUEST) req: Tagged) {
      steps.push(`constructor sees who=${req.who ?? "-"}`);
      this.req = req;
    }
  }
  @Injectable()
  class Marks implements CanActivate {
    canActivate(context: ExecutionContext): boolean {
      steps.push("guard sets who=t-acme");
      context.switchToHttp().getRequest<Tagged>().who = "t-acme";
      return true;
    }
  }
  @Controller("late")
  class LateController {
    readonly late: Late;
    constructor(late: Late) {
      this.late = late;
    }
    @Get() get(): string {
      steps.push(`handler reads who=${this.late.req.who ?? "-"}`);
      return "ok";
    }
  }
  @Module({
    controllers: [LateController],
    providers: [Late, { provide: APP_GUARD, useClass: Marks }],
  })
  class Order {}
  const { app, url } = await start(Order);
  await get(`${url}/late`);
  console.log(`C ${steps.join("; ")}`);
  await app.close();
}
