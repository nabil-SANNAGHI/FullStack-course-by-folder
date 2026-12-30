// file: acme-orders/api-nest/test/app-module.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import type { TestContext } from "node:test";
import "reflect-metadata";
import { Test } from "@nestjs/testing";
import { AppModule } from "../src/app.module.mts";
import { OrdersService } from "../src/orders/orders.service.mts";
import { TenantOrders } from "../src/tenant/tenant-orders.mts";
import { ORDER_STORE } from "../src/tokens.mts";
import { TOKEN, tempDir } from "./helpers.mts";

async function compileApp(t: TestContext) {
  const env = { API_TOKEN: TOKEN, DATA_DIR: await tempDir(t) };
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule.register({ env })],
  }).compile();
  t.after(() => moduleRef.close());
  return moduleRef;
}

test("AppModule compiles with a valid environment", async (t) => {
  const moduleRef = await compileApp(t);
  assert.ok(moduleRef.get(OrdersService) instanceof OrdersService);
});

test("get(OrdersService) twice is one instance", async (t) => {
  const moduleRef = await compileApp(t);
  assert.equal(moduleRef.get(OrdersService), moduleRef.get(OrdersService));
});

test("the store is not in the root module: strict get fails", async (t) => {
  const moduleRef = await compileApp(t);
  assert.throws(
    () => moduleRef.get(ORDER_STORE, { strict: true }),
    /Nest could not find Symbol\(ORDER_STORE\) element/,
  );
});

test("the build kept the constructor metadata", () => {
  const types: unknown = Reflect.getMetadata("design:paramtypes", OrdersService);
  // The logger is an interface (Object); the tenant's orders are a class.
  assert.deepEqual(types, [Object, TenantOrders]);
});
