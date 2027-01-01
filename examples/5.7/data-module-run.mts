// file: examples/5.7/data-module-run.mts
// One three-line controller, four boots: each adapter name answers the same body, a
// "file" boot without the store module fails naming ORDER_STORE, and a test double
// replaces the adapter by its token. Port 0: the system picks a free port.
import "reflect-metadata";
import { Controller, Get, Inject, Module, Param } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { Test } from "@nestjs/testing";
import type { DatabaseSync } from "node:sqlite";
import { makeOrder } from "./order-cut.mts";
import { DataModule, ORDER_ADAPTER, ORDER_REPOSITORY } from "./data-module.mts";
import { SQLITE_DB, StoreModule } from "./data-module.mts";
import type { AdapterName } from "./data-module.mts";
import type { OrderRepository } from "./order-repository.mts";

@Controller("orders")
class OrdersController {
  readonly orders: OrderRepository;
  constructor(@Inject(ORDER_REPOSITORY) orders: OrderRepository) {
    this.orders = orders;
  }
  @Get(":ref")
  one(@Param("ref") ref: string) {
    return this.orders.get(ref);
  }
}

@Module({ controllers: [OrdersController] })
class OrdersModule {}

function appFor(adapter: AdapterName, withStore: boolean) {
  @Module({
    imports: [...(withStore && adapter === "file" ? [StoreModule] : []),
      DataModule.register({ adapter }), OrdersModule],
  })
  class AppModule {}
  return AppModule;
}

const quiet = { logger: false, abortOnError: false } as const;

const bodies: string[] = [];
for (const adapter of ["memory", "file", "sqlite"] as const) {
  const app = await NestFactory.create(appFor(adapter, true), quiet);
  await app.get<OrderRepository>(ORDER_REPOSITORY).put(makeOrder("PO-1"));
  await app.listen(0);
  const res = await fetch(`${await app.getUrl()}/orders/PO-1`);
  const body = await res.text();
  bodies.push(body);
  const { ref, currency } = JSON.parse(body) as { ref: string; currency: string };
  console.log(adapter.padEnd(6), res.status, ref, currency, `${body.length} bytes`);
  const db = adapter === "sqlite" ? app.get<DatabaseSync>(SQLITE_DB) : undefined;
  if (db !== undefined) console.log("sqlite open before close:", db.isOpen);
  await app.close();
  if (db !== undefined) console.log("sqlite open after close: ", db.isOpen);
}

console.log("same body from all three:", bodies.every((b) => b === bodies[0]));

try {
  await NestFactory.create(appFor("file", false), quiet);
} catch (error) {
  const first = (error as Error).message.split("\n")[0] ?? "";
  console.log(first.replace(" Please", "\n  Please")
    .replace(" at index", "\n  at index"));
}

const seen: string[] = [];
const double = { get: async (ref: string) => (seen.push(ref), undefined) };
const moduleRef = await Test.createTestingModule({ imports: [appFor("memory", false)] })
  .overrideProvider(ORDER_ADAPTER).useValue(double).compile();
const repository = moduleRef.get<OrderRepository>(ORDER_REPOSITORY);
console.log("double answers:", await repository.get("PO-9"), seen);
await moduleRef.close();
