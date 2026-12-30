// file: examples/5.5/binding.mts
import {
  BadRequestException, Body, Controller, Get, Injectable, Module, Post,
} from "@nestjs/common";
import type { CanActivate, INestApplication, PipeTransform, Type } from "@nestjs/common";
import { APP_GUARD, APP_PIPE, NestFactory } from "@nestjs/core";
import { Test } from "@nestjs/testing";
import type { AddressInfo } from "node:net";

@Injectable()
class Clock {}
@Injectable()
class NeedsClock implements CanActivate {
  readonly clock: Clock | undefined;
  constructor(clock?: Clock) {
    this.clock = clock;
  }
  canActivate(): boolean {
    return this.clock !== undefined;
  }
}
@Injectable()
class Deny implements CanActivate {
  canActivate(): boolean {
    return false;
  }
}
@Controller("a")
class A {
  @Get() a(): string { return "a"; }
}
@Controller("orders")
class Orders {
  @Post() create(@Body() body: unknown): unknown { return body; }
}
class RefPipe implements PipeTransform {
  transform(value: unknown): unknown {
    const ref = (value as { ref?: unknown } | undefined)?.ref;
    if (typeof ref !== "string") throw new BadRequestException("ref is required");
    return value;
  }
}

@Module({ controllers: [A] })
class ModuleA {}
@Module({ providers: [{ provide: APP_GUARD, useClass: Deny }] })
class DenyModule {}
@Module({ imports: [ModuleA, DenyModule] })
class Elsewhere {}
@Module({
  controllers: [A],
  providers: [Clock, { provide: APP_GUARD, useClass: NeedsClock }],
})
class Injected {}
@Module({ controllers: [A] })
class Plain {}
@Module({
  controllers: [A],
  providers: [{ provide: APP_GUARD, useClass: Deny }],
})
class Bound {}
@Module({
  controllers: [A],
  providers: [Deny, { provide: APP_GUARD, useExisting: Deny }],
})
class Existing {}
@Module({ controllers: [Orders] })
class OrdersModule {}
@Module({ providers: [{ provide: APP_PIPE, useClass: RefPipe }] })
class PipelineModule {}

async function status(
  app: INestApplication,
  path = "/a",
  body?: string,
): Promise<number> {
  await app.listen(0, "127.0.0.1");
  const { port } = app.getHttpServer().address() as AddressInfo;
  try {
    const res = await fetch(`http://127.0.0.1:${port}${path}`, {
      method: body === undefined ? "GET" : "POST",
      body,
      headers: body === undefined ? {} : { "content-type": "application/json" },
      signal: AbortSignal.timeout(2000),
    });
    return res.status;
  } finally {
    await app.close();
  }
}
const real = (root: Type<unknown>, setup?: (app: INestApplication) => void) =>
  NestFactory.create(root, { logger: false, abortOnError: false }).then((app) => {
    setup?.(app);
    return app;
  });
const tested = async (root: Type<unknown>, override?: Type<unknown>) => {
  const builder = Test.createTestingModule({ imports: [root] });
  const compiled = override === undefined ? builder
    : builder.overrideProvider(override).useValue({ canActivate: () => true });
  return (await compiled.compile()).createNestApplication({ logger: false });
};

const row = (label: string, code: number) => console.log(`${label.padEnd(48)}${code}`);
row("APP_GUARD in a module with no controller", await status(await real(Elsewhere)));
row("APP_GUARD useClass, Clock injected", await status(await real(Injected)));
row("useGlobalGuards(new NeedsClock())", await status(
  await real(Plain, (app) => app.useGlobalGuards(new NeedsClock()))));
row("useGlobalGuards(new NeedsClock(new Clock()))", await status(
  await real(Plain, (app) => app.useGlobalGuards(new NeedsClock(new Clock())))));
row("guard set in main.ts (not run), testing module", await status(await tested(Plain)));
row("APP_GUARD, testing module", await status(await tested(Bound)));
row("overrideGuard(Deny) on APP_GUARD useClass", await status(
  (await Test.createTestingModule({ imports: [Bound] })
    .overrideGuard(Deny).useValue({ canActivate: () => true }).compile())
    .createNestApplication({ logger: false })));
row("APP_GUARD useExisting + overrideProvider", await status(
  await tested(Existing, Deny)));
const bad = '{"qty":1}';
row("POST bad body, OrdersModule only", await status(
  await tested(OrdersModule), "/orders", bad));
row("POST bad body, + PipelineModule", await status(
  (await Test.createTestingModule({ imports: [OrdersModule, PipelineModule] }).compile())
    .createNestApplication({ logger: false }), "/orders", bad));
