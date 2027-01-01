// file: examples/5.5/quiz/quiz.mts
// The 5.5.15 quiz: one program, one line of output for each of the nine items.
// Usage (repository root): node scripts/run-nest-example.mjs examples/5.5/quiz/quiz.mts
import "reflect-metadata";
import {
  Catch, Controller, createParamDecorator, Get, HttpException, Injectable, Module,
  Param, Query, Req, UnauthorizedException, UseGuards,
} from "@nestjs/common";
import type {
  ArgumentMetadata, ArgumentsHost, CallHandler, CanActivate, ExceptionFilter,
  ExecutionContext, INestApplication, NestInterceptor, NestMiddleware, PipeTransform,
} from "@nestjs/common";
import type { MiddlewareConsumer, NestModule } from "@nestjs/common";
import {
  APP_GUARD, APP_INTERCEPTOR, APP_PIPE, NestFactory, Reflector,
} from "@nestjs/core";
import { Test } from "@nestjs/testing";
import type { AddressInfo } from "node:net";
import { Observable, retry, tap } from "rxjs";

const log: string[] = [];
const note = (name: string): void => { log.push(name); };

class Mark implements NestMiddleware {
  use(_req: unknown, _res: unknown, next: () => void): void {
    note("middleware");
    next();
  }
}
@Injectable()
class Gate implements CanActivate {
  canActivate(): boolean { note("guard"); return true; }
}
@Injectable()
class Around implements NestInterceptor {
  intercept(_context: ExecutionContext, next: CallHandler): Observable<unknown> {
    note("interceptor:in");
    return next.handle().pipe(tap(() => note("interceptor:out")));
  }
}
@Injectable()
class Seen implements PipeTransform {
  transform(value: unknown, metadata: ArgumentMetadata): unknown {
    note(`pipe:${metadata.type}`);
    return value;
  }
}
@Controller("t")
class Traced {
  @Get() handler(@Query("q") q: string): string { note("handler"); return q ?? ""; }
}
@Module({
  controllers: [Traced],
  providers: [
    { provide: APP_GUARD, useClass: Gate },
    { provide: APP_INTERCEPTOR, useClass: Around },
    { provide: APP_PIPE, useClass: Seen },
  ],
})
class Ordered implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(Mark).forRoutes(Traced);
  }
}

class No implements CanActivate { canActivate(): boolean { return false; } }
@Injectable()
class Bare implements CanActivate {
  canActivate(): boolean { throw new UnauthorizedException(); }
}
@Controller("no") @UseGuards(No)
class Closed { @Get() get(): string { return "open"; } }
@Controller("bare") @UseGuards(Bare)
class Refuses { @Get() get(): string { return "open"; } }
@Module({ controllers: [Closed, Refuses] })
class Shut {}

@Injectable()
class Token implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    return context.switchToHttp().getRequest<{ headers: object }>().headers
      .hasOwnProperty("authorization");
  }
}
@Controller("known")
class Known { @Get() get(): string { return "known"; } }
@Module({ controllers: [Known], providers: [{ provide: APP_GUARD, useClass: Token }] })
class Guarded {}

const Roles = Reflector.createDecorator<string[]>();
@Injectable()
class Merge implements CanActivate {
  private readonly reflector: Reflector;
  constructor(reflector: Reflector) { this.reflector = reflector; }
  canActivate(context: ExecutionContext): boolean {
    note(`merge ${JSON.stringify(this.reflector.getAllAndMerge(Roles,
      [context.getHandler(), context.getClass()]))}`);
    return true;
  }
}
@Controller("roles") @Roles(["shopper"])
class Both { @Get() @Roles(["staff"]) get(): string { return "roles"; } }
@Module({ controllers: [Both], providers: [{ provide: APP_GUARD, useClass: Merge }] })
class Roled {}

let runs = 0;
@Injectable()
class Again implements NestInterceptor {
  intercept(_context: ExecutionContext, next: CallHandler): Observable<unknown> {
    return next.handle().pipe(retry(2));
  }
}
@Controller("again")
class Flaky {
  @Get() get(): string { runs += 1; throw new Error("always fails"); }
}
@Module({
  controllers: [Flaky],
  providers: [{ provide: APP_INTERCEPTOR, useClass: Again }],
})
class Retried {}

@Catch(HttpException)
class Specific implements ExceptionFilter {
  catch(_error: unknown, host: ArgumentsHost): void {
    host.switchToHttp().getResponse<{ send(body: string): void }>().send("specific");
  }
}
@Catch()
class CatchAll implements ExceptionFilter {
  catch(_error: unknown, host: ArgumentsHost): void {
    host.switchToHttp().getResponse<{ send(body: string): void }>().send("catch-all");
  }
}
@Controller("fail")
class Fails { @Get() get(): never { throw new UnauthorizedException(); } }
@Module({ controllers: [Fails] })
class Failing {}

@Controller("denied")
class Denied { @Get() get(): string { return "denied"; } }
@Module({ controllers: [Denied], providers: [{ provide: APP_GUARD, useClass: No }] })
class Locked {}

const Verb = createParamDecorator((_d: unknown, context: ExecutionContext) =>
  context.switchToHttp().getRequest<{ method: string }>().method);
@Controller("six")
class Six {
  @Get(":id")
  all(@Param("id") id: string, @Query("q") q: string, @Query() all: unknown,
    @Req() req: unknown, @Verb() verb: string, @Req() again: unknown): string {
    void [id, q, all, req, verb, again];
    return "six";
  }
}
@Module({ controllers: [Six], providers: [{ provide: APP_PIPE, useClass: Seen }] })
class Sixed {}

async function ask(app: INestApplication, path: string, auth = false): Promise<Response> {
  await app.listen(0, "127.0.0.1");
  const { port } = app.getHttpServer().address() as AddressInfo;
  return fetch(`http://127.0.0.1:${port}${path}`, {
    headers: auth ? { authorization: "Bearer x" } : {}, signal: AbortSignal.timeout(2000),
  });
}
async function once<T>(app: INestApplication, run: () => Promise<T>): Promise<T> {
  try { return await run(); } finally { await app.close(); }
}
const make = (module: new () => object): Promise<INestApplication> =>
  NestFactory.create(module, { logger: false, abortOnError: false });

let app = await make(Ordered);
await once(app, () => ask(app, "/t?q=1"));
console.log(1, log.join(" > "));
app = await make(Shut);
console.log(2, (await once(app, () => ask(app, "/no"))).status);
app = await make(Shut);
console.log(3, (await once(app, () => ask(app, "/bare"))).status);
app = await make(Guarded);
console.log(4, (await once(app, () => ask(app, "/nowhere"))).status);
log.length = 0;
app = await make(Roled);
await once(app, () => ask(app, "/roles"));
console.log(5, log.join(""));
app = await make(Retried);
await once(app, () => ask(app, "/again"));
console.log(6, runs);
app = await make(Failing);
app.useGlobalFilters(new Specific(), new CatchAll());
console.log(7, await once(app, async () => (await ask(app, "/fail")).text()));
const testing = await Test.createTestingModule({ imports: [Locked] })
  .overrideGuard(No).useValue({ canActivate: () => true }).compile();
app = testing.createNestApplication({ logger: false });
console.log(8, (await once(app, () => ask(app, "/denied"))).status);
log.length = 0;
app = await make(Sixed);
await once(app, () => ask(app, "/six/1?q=a"));
console.log(9, log.filter((line) => line.startsWith("pipe:")).length, "of 6");
