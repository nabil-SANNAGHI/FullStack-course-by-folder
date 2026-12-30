// file: examples/5.5/clinic.mts
import {
  BadRequestException, Catch, Controller, Get, HttpException, Injectable, Module,
  UseGuards,
} from "@nestjs/common";
import type {
  ArgumentsHost, CanActivate, ExceptionFilter, INestApplication, MiddlewareConsumer,
  NestModule, Type,
} from "@nestjs/common";
import { APP_GUARD, NestFactory } from "@nestjs/core";
import { Test } from "@nestjs/testing";
import type { Response } from "express";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";

@Injectable() class Deny implements CanActivate {
  canActivate(): boolean { return false; }
}
@Controller("plain") class Plain { @Get() get(): string { return "plain"; } }
@Controller("shut") @UseGuards(Deny) class Shut {
  @Get() get(): string { return "shut"; }
}
@Controller("boom") class Boom {
  @Get() get(): never { throw new BadRequestException(); }
}
@Catch() class All implements ExceptionFilter {
  catch(_e: unknown, host: ArgumentsHost): void {
    host.switchToHttp().getResponse<Response>().status(400).json({ by: "All" });
  }
}
@Catch(HttpException) class AnyHttp implements ExceptionFilter {
  catch(_e: unknown, host: ArgumentsHost): void {
    host.switchToHttp().getResponse<Response>().status(400).json({ by: "AnyHttp" });
  }
}
const mark = (name: string) =>
  (_req: IncomingMessage, res: ServerResponse, next: () => void): void => {
    res.setHeader(`x-${name}`, "1");
    next();
  };
@Module({ controllers: [Plain, Shut] }) class Two {}
@Module({ controllers: [Plain] }) class One {}
@Module({ controllers: [Boom] }) class Fails {}
@Module({ controllers: [Plain] }) class Scoped implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(mark("controller")).forRoutes(Plain);
    consumer.apply(mark("path")).forRoutes("{*splat}");
  }
}
@Module({ controllers: [Plain], providers: [{ provide: APP_GUARD, useClass: Deny }] })
class Bound {}
@Module({
  controllers: [Plain],
  providers: [Deny, { provide: APP_GUARD, useExisting: Deny }],
})
class Existing {}

const real = (root: Type<unknown>, setup?: (app: INestApplication) => void) =>
  NestFactory.create(root, { logger: false, abortOnError: false }).then((app) => {
    setup?.(app);
    return app;
  });
const open = { canActivate: () => true };
async function show(label: string, app: INestApplication, paths: string[],
  detail: (res: globalThis.Response) => Promise<string>): Promise<void> {
  await app.listen(0, "127.0.0.1");
  const { port } = app.getHttpServer().address() as AddressInfo;
  try {
    for (const path of paths) {
      const res = await fetch(`http://127.0.0.1:${port}${path}`,
        { signal: AbortSignal.timeout(2000) });
      const text = await detail(res);
      console.log(`${label.padEnd(36)}${path.padEnd(9)}${res.status} ${text}`);
    }
  } finally {
    await app.close();
  }
}
const body = async (res: globalThis.Response) => (await res.text()).slice(0, 27);
const marks = async (res: globalThis.Response) =>
  `controller=${res.headers.get("x-controller") ?? "-"}`
  + ` path=${res.headers.get("x-path") ?? "-"}`;

await show("a. one guarded controller", await real(Two), ["/shut", "/plain"], body);
await show("b. forRoutes(Plain), {*splat}", await real(Scoped), ["/plain", "/nowhere"],
  marks);
await show("c. useGlobalGuards, real app", await real(One,
  (app) => app.useGlobalGuards(new Deny())), ["/plain"], body);
await show("c. same module, testing app", (await Test.createTestingModule(
  { imports: [One] }).compile()).createNestApplication({ logger: false }),
["/plain"], body);
await show("d. filters [AnyHttp, All]", await real(Fails,
  (app) => app.useGlobalFilters(new AnyHttp(), new All())), ["/boom"], body);
await show("d. filters [All, AnyHttp]", await real(Fails,
  (app) => app.useGlobalFilters(new All(), new AnyHttp())), ["/boom"], body);
await show("e. overrideGuard on useClass", (await Test.createTestingModule(
  { imports: [Bound] }).overrideGuard(Deny).useValue(open).compile())
  .createNestApplication({ logger: false }), ["/plain"], body);
await show("e. useExisting + overrideProvider", (await Test.createTestingModule(
  { imports: [Existing] }).overrideProvider(Deny).useValue(open).compile())
  .createNestApplication({ logger: false }), ["/plain"], body);
