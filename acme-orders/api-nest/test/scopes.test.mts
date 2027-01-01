// file: acme-orders/api-nest/test/scopes.test.mts
import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { test } from "node:test";
import type { TestContext } from "node:test";
import { Controller, Get, Injectable, Module, Scope } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";

// Counts only: what a scope costs is Chapter 5.6's question.
const made = { shared: 0, perRequest: 0, consumer: 0, transient: 0 };

@Injectable()
class Shared {
  constructor() { made.shared += 1; }
}

@Injectable({ scope: Scope.REQUEST })
class PerRequest {
  constructor() { made.perRequest += 1; }
}

@Injectable()
class Consumer {
  readonly dep: PerRequest;
  constructor(dep: PerRequest) {
    this.dep = dep;
    made.consumer += 1;
  }
}

@Injectable({ scope: Scope.TRANSIENT })
class Helper {
  constructor() { made.transient += 1; }
}

@Injectable()
class Billing {
  readonly helper: Helper;
  constructor(helper: Helper) { this.helper = helper; }
}

@Injectable()
class Shipping {
  readonly helper: Helper;
  constructor(helper: Helper) { this.helper = helper; }
}

@Controller("plain")
class PlainController {
  constructor(_shared: Shared) {}
  @Get()
  get(): string { return "plain"; }
}

@Controller("scoped")
class ScopedController {
  constructor(_consumer: Consumer) {}
  @Get()
  get(): string { return "scoped"; }
}

@Module({ controllers: [PlainController], providers: [Shared] })
class DefaultApp {}
@Module({ controllers: [ScopedController], providers: [Consumer, PerRequest] })
class RequestApp {}
@Module({ providers: [Helper, Billing, Shipping] })
class TransientApp {}

const limit = { timeout: 30_000 };

async function boot(t: TestContext, root: new () => unknown) {
  for (const key of Object.keys(made) as (keyof typeof made)[]) made[key] = 0;
  const app = await NestFactory.create(root, { logger: false, abortOnError: false });
  t.after(() => app.close());
  await app.listen(0, "127.0.0.1");
  const { port } = app.getHttpServer().address() as AddressInfo;
  const request = async (route: string) =>
    (await fetch(`http://127.0.0.1:${port}/${route}`)).text();
  return { app, request };
}

test("a DEFAULT provider is built once for three requests", limit, async (t) => {
  const { request } = await boot(t, DefaultApp);
  assert.equal(made.shared, 1);
  for (let i = 0; i < 3; i++) await request("plain");
  assert.equal(made.shared, 1);
});

test("a REQUEST provider and its consumer are built per request", limit, async (t) => {
  const { request } = await boot(t, RequestApp);
  assert.deepEqual([made.perRequest, made.consumer], [0, 0]);
  for (let i = 0; i < 3; i++) await request("scoped");
  assert.deepEqual([made.perRequest, made.consumer], [3, 3]);
});

test("a TRANSIENT provider is built once per consumer", limit, async (t) => {
  const { app } = await boot(t, TransientApp);
  assert.equal(made.transient, 2);
  assert.notEqual(app.get(Billing).helper, app.get(Shipping).helper);
});
