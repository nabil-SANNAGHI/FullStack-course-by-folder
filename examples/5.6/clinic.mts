// file: examples/5.6/clinic.mts
// The debugging clinic (Section 5.6.13): five symptoms of this chapter, each run broken
// beside its fix. Servers listen on port 0. It sets one process.env key (symptom a) and
// puts the environment back in `finally`.
import type { CanActivate, ExecutionContext, Type } from "@nestjs/common";
import { Controller, Get, Inject, Injectable, Module, Scope } from "@nestjs/common";
import { ForbiddenException, Headers, Req, UnauthorizedException } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { APP_GUARD, NestFactory, REQUEST } from "@nestjs/core";
import type { Request } from "express";
import type { AddressInfo } from "node:net";

const quiet = { logger: false, abortOnError: false } as const;
const row = (label: string, text: string): void =>
  console.log(`${label.padEnd(34)}${text}`);
const before = { ...process.env };

// a. validate writes its result into process.env; the next app reads it back.
async function boot(options: Parameters<typeof ConfigModule.forRoot>[0]) {
  @Module({ imports: [ConfigModule.forRoot({ ignoreEnvFile: true, ...options })] })
  class Root {}
  const app = await NestFactory.createApplicationContext(Root, quiet);
  const mode = app.get(ConfigService).get("TENANT_MODE");
  await app.close();
  return String(mode);
}
const check = (): Record<string, unknown> => ({ TENANT_MODE: "strict" });
async function symptomA(): Promise<void> {
  await boot({ validate: check });
  row("a. validate, then a fresh app", `TENANT_MODE=${await boot({})}`);
  delete process.env["TENANT_MODE"];
  await boot({ load: [check] });
  row("a. load closure, then a fresh app", `TENANT_MODE=${await boot({})}`);
}

// Shared: a stub bearer guard sets req.principal (a fixture, not a credential).
type Guarded = Request & { principal?: string };
@Injectable() class Bearer implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Guarded>();
    if (req.headers.authorization !== "Bearer tok-ana") throw new UnauthorizedException();
    req.principal = "t-acme";
    return true;
  }
}
async function serve(root: Type<unknown>, call: (url: string) => Promise<void>) {
  const app = await NestFactory.create(root, quiet);
  await app.listen(0, "127.0.0.1");
  const { port } = app.getHttpServer().address() as AddressInfo;
  try {
    await call(`http://127.0.0.1:${port}`);
  } finally {
    await app.close();
  }
}
const hit = async (label: string, url: string, tenant?: string): Promise<void> => {
  const headers: Record<string, string> = { authorization: "Bearer tok-ana" };
  if (tenant !== undefined) headers["x-tenant-id"] = tenant;
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(2000) });
  row(label, `${res.status} ${(await res.text()).slice(0, 22)}`);
};

// b. a global guard that needs a request-scoped provider.
@Injectable({ scope: Scope.REQUEST }) class Scoped {
  readonly req: Guarded;
  constructor(@Inject(REQUEST) req: Guarded) {
    this.req = req;
  }
}
@Injectable() class NeedsScoped implements CanActivate {
  readonly scoped: Scoped;
  constructor(scoped: Scoped) {
    this.scoped = scoped;
  }
  canActivate(): boolean {
    return true;
  }
}
@Controller("o") class Orders {
  @Get("weak") weak(@Headers("x-tenant-id") id: string): string {
    return `orders of ${id}`; // c. the claim, believed
  }
  @Get("strong") strong(@Headers("x-tenant-id") id: string | undefined,
    @Req() req: Guarded): string {
    if (id !== undefined && id !== req.principal) {
      throw new ForbiddenException("MISMATCH");
    }
    return `orders of ${req.principal}`; // c. the principal decides
  }
}
@Module({ controllers: [Orders], providers: [Scoped, NeedsScoped,
  { provide: APP_GUARD, useClass: NeedsScoped }] }) class Broken {}
@Module({ controllers: [Orders], providers: [Bearer,
  { provide: APP_GUARD, useClass: Bearer }] }) class Fixed {}
async function symptomsBC(): Promise<void> {
  try {
    await NestFactory.create(Broken, quiet);
    row("b. scoped dependency in APP_GUARD", "booted");
  } catch (error) {
    const found = /depends on a request-scoped provider/.exec((error as Error).message);
    row("b. scoped dependency in APP_GUARD", `refused: ${found?.[0] ?? "?"}`);
  }
  await serve(Fixed, async (url) => {
    await hit("b. guard reads the request", `${url}/o/strong`);
    await hit("c. header trusted (weak)", `${url}/o/weak`, "t-globex");
    await hit("c. principal decides (strong)", `${url}/o/strong`, "t-globex");
  });
}

// d. a dotted tenant id inside a config path.
async function symptomD(): Promise<void> {
  const tenants = { "acme.corp": { timeoutMs: 5 } };
  @Module({ imports: [ConfigModule.forRoot({ ignoreEnvFile: true,
    load: [() => ({ tenants })] })] }) class Root {}
  const app = await NestFactory.createApplicationContext(Root, quiet);
  const config = app.get(ConfigService);
  const path = config.get("tenants.acme.corp.timeoutMs");
  row('d. get("tenants.acme.corp...")', String(path));
  const own = config.get<typeof tenants>("tenants");
  row('d. get("tenants")[id]', String(own?.["acme.corp"]?.timeoutMs));
  await app.close();
}

// e. a tenant prefix without a separator.
function symptomE(): void {
  const keys = ["t-a:PO-1", "t-ab:PO-9"];
  const list = (prefix: string): string =>
    `[${keys.filter((k) => k.startsWith(prefix)).join(" ")}]`;
  row("e. prefix t-a (no separator)", `t-a lists ${list("t-a")}`);
  row("e. prefix t-a:", `t-a lists ${list("t-a:")}`);
}

try {
  await symptomA();
  await symptomsBC();
  await symptomD();
  symptomE();
} finally {
  for (const key of Object.keys(process.env)) {
    if (!(key in before)) delete process.env[key];
  }
}
