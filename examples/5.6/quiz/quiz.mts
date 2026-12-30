// file: examples/5.6/quiz/quiz.mts
// The 5.6.15 quiz: one program, one line of output for each of the nine items.
// It sets two process.env keys (items 4 and 5) and removes them in `finally`.
// Usage (repository root): node scripts/run-nest-example.mjs examples/5.6/quiz/quiz.mts
import { AsyncLocalStorage } from "node:async_hooks";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import type { ArgumentsHost, CallHandler, CanActivate } from "@nestjs/common";
import type { ExceptionFilter, ExecutionContext } from "@nestjs/common";
import type { INestApplication, NestInterceptor, Type } from "@nestjs/common";
import { Catch, Controller, ForbiddenException, Get, Headers } from "@nestjs/common";
import { Inject, Injectable, Module, Req, Scope } from "@nestjs/common";
import { UnauthorizedException } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from "@nestjs/core";
import { NestFactory, REQUEST } from "@nestjs/core";
import type { Request, Response as Reply } from "express";
import { Observable } from "rxjs";

const quiet = { logger: false, abortOnError: false } as const;
const say = (n: number, text: string): void => console.log(n, text);
type Options = Parameters<typeof ConfigModule.forRoot>[0];
function context(options: Options) {
  @Module({ imports: [ConfigModule.forRoot({ ignoreEnvFile: true, ...options })] })
  class Root {}
  return NestFactory.createApplicationContext(Root, quiet);
}
async function serve<T>(root: Type<unknown>, run: (url: string) => Promise<T>) {
  const app: INestApplication = await NestFactory.create(root, quiet);
  await app.listen(0, "127.0.0.1");
  const { port } = app.getHttpServer().address() as AddressInfo;
  try {
    return await run(`http://127.0.0.1:${port}`);
  } finally {
    await app.close();
  }
}
const call = (url: string, headers: Record<string, string> = {}) =>
  fetch(url, { headers, signal: AbortSignal.timeout(2000) });

const dir = await mkdtemp(path.join(tmpdir(), "quiz-"));
try {
  // 1 and 2: a missing key.
  const config = (await context({ load: [() => ({ PORT: 3700 })] })).get(ConfigService);
  say(1, String(config.get("PROT")));
  try {
    config.getOrThrow("PROT");
  } catch (error) {
    say(2, (error as Error).message);
  }

  // 3: forRoot without isGlobal, read from a feature module.
  @Injectable() class Reader {
    readonly config: ConfigService;
    constructor(config: ConfigService) {
      this.config = config;
    }
  }
  @Module({ providers: [Reader] }) class Feature {}
  try {
    @Module({ imports: [ConfigModule.forRoot({ ignoreEnvFile: true }), Feature] })
    class Local {}
    await NestFactory.createApplicationContext(Local, quiet);
    say(3, "booted");
  } catch (error) {
    say(3, (error as Error).constructor.name);
  }

  // 4: what validate leaves in process.env.
  await (await context({ validate: () => ({ PORT: 3700 }) })).close();
  say(4, JSON.stringify(process.env["PORT"]));
  delete process.env["PORT"];

  // 5: a file value against a real environment value.
  const file = path.join(dir, "app.env");
  await writeFile(file, "PORT=3000\n");
  process.env["PORT"] = "9999";
  const both = await context({ ignoreEnvFile: false, envFilePath: file });
  say(5, JSON.stringify(both.get(ConfigService).get("PORT")));
  await both.close();
} finally {
  delete process.env["PORT"];
  await rm(dir, { recursive: true, force: true });
}

// 6: a request-scoped provider, built how often.
let built = 0;
@Injectable({ scope: Scope.REQUEST })
class PerRequest {
  readonly req: Request;
  constructor(@Inject(REQUEST) req: Request) {
    this.req = req;
    built += 1;
  }
}
@Controller("p")
class Uses {
  readonly per: PerRequest;
  constructor(per: PerRequest) {
    this.per = per;
  }
  @Get() get(): string {
    return this.per.req.url;
  }
}
@Module({ controllers: [Uses], providers: [PerRequest] }) class Scoped {}
await serve(Scoped, async (url) => {
  const atBoot = built;
  for (let i = 0; i < 3; i++) await call(`${url}/p`);
  say(6, `${atBoot} after boot, ${built} after 3 requests`);
});

// 7: the box of an interceptor's run, read in an exception filter.
const als = new AsyncLocalStorage<{ tenant: string }>();
@Catch() class Reads implements ExceptionFilter {
  catch(_error: unknown, host: ArgumentsHost): void {
    const text = `filter sees ${als.getStore()?.tenant ?? "-"}`;
    host.switchToHttp().getResponse<Reply>().status(500).send(text);
  }
}
@Injectable() class Runs implements NestInterceptor {
  intercept(_context: ExecutionContext, next: CallHandler): Observable<unknown> {
    return new Observable((sub) =>
      als.run({ tenant: "acme" }, () => next.handle().subscribe(sub)));
  }
}
@Controller("b") class Boom {
  @Get() get(): never {
    throw new Error("boom");
  }
}
@Module({ controllers: [Boom], providers: [{ provide: APP_FILTER, useClass: Reads },
  { provide: APP_INTERCEPTOR, useClass: Runs }] }) class Boxed {}
say(7, await serve(Boxed, async (url) => (await call(`${url}/b`)).text()));

// 8: a header that names another tenant than the token's.
type Marked = Request & { principal?: string };
@Injectable() class Bearer implements CanActivate {
  canActivate(c: ExecutionContext): boolean {
    const req = c.switchToHttp().getRequest<Marked>();
    if (req.headers.authorization !== "Bearer tok-ana") throw new UnauthorizedException();
    req.principal = "t-acme";
    return true;
  }
}
@Controller("o") class Orders {
  @Get() get(@Headers("x-tenant-id") id: string, @Req() req: Marked): string {
    if (id !== req.principal) throw new ForbiddenException("TENANT_MISMATCH");
    return `orders of ${req.principal}`;
  }
}
@Module({ controllers: [Orders], providers: [{ provide: APP_GUARD, useClass: Bearer }] })
class Checked {}
say(8, String(await serve(Checked, async (url) => (await call(`${url}/o`, {
  authorization: "Bearer tok-ana", "x-tenant-id": "t-globex" })).status)));

// 9: a tenant prefix without its separator.
const keys = ["t-a:PO-1", "t-ab:PO-9"];
say(9, `[${keys.filter((k) => k.startsWith("t-a")).join(" ")}]`);
