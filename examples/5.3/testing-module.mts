// file: examples/5.3/testing-module.mts
import assert from "node:assert/strict";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { test } from "node:test";
import { Controller, Get, Inject, Injectable, Module } from "@nestjs/common";
import { Test } from "@nestjs/testing";

interface Clock {
  now(): number;
}
const CLOCK = Symbol("CLOCK");
let realClocks = 0;

@Injectable()
class OrdersService {
  readonly clock: Clock;
  constructor(@Inject(CLOCK) clock: Clock) {
    this.clock = clock;
  }
  place(qty: number): string {
    return `${qty} at ${this.clock.now()}`;
  }
}

@Controller("orders")
class OrdersController {
  readonly service: OrdersService;
  constructor(service: OrdersService) {
    this.service = service;
  }
  @Get()
  list(): string {
    return this.service.place(2);
  }
}

const realClock = {
  provide: CLOCK,
  useFactory: (): Clock => {
    realClocks += 1;
    return { now: () => Date.now() };
  },
};
@Module({ controllers: [OrdersController], providers: [OrdersService, realClock] })
class AppModule {}

const fixed = { now: () => 1000 };

test("service test: a fixed clock, no server, the real factory never runs", async (t) => {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(CLOCK)
    .useValue(fixed)
    .compile();
  t.after(() => moduleRef.close());
  assert.equal(moduleRef.get(OrdersService).place(2), "2 at 1000");
  assert.equal(moduleRef.get(OrdersController).list(), "2 at 1000");
  assert.equal(realClocks, 0);
});

test("useClass and useFactory swap the same token", async (t) => {
  class Later implements Clock {
    now(): number {
      return 2000;
    }
  }
  const byClass = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(CLOCK)
    .useClass(Later)
    .compile();
  t.after(() => byClass.close());
  const byFactory = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(CLOCK)
    .useFactory({ factory: () => ({ now: () => 3000 }) })
    .compile();
  t.after(() => byFactory.close());
  assert.equal(byClass.get(OrdersService).place(1), "1 at 2000");
  assert.equal(byFactory.get(OrdersService).place(1), "1 at 3000");
  assert.equal(realClocks, 0);
});

test("no override: the real factory runs", async (t) => {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  t.after(() => moduleRef.close());
  assert.equal(realClocks, 1);
});

test("init builds the app without a port; listen(0) opens one", async (t) => {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(CLOCK)
    .useValue(fixed)
    .compile();
  const app = moduleRef.createNestApplication({ logger: false });
  t.after(() => app.close());
  await app.init();
  const server = app.getHttpServer() as Server;
  console.log("after init, listening:", server.listening);
  await app.listen(0, "127.0.0.1");
  console.log("after listen, listening:", server.listening);
  const { port } = server.address() as AddressInfo;
  const res = await fetch(`http://127.0.0.1:${port}/orders`);
  console.log("GET /orders ->", res.status, await res.text());
  assert.equal(res.status, 200);
});
