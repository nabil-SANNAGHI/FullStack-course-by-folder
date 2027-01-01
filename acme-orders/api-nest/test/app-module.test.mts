// file: acme-orders/api-nest/test/app-module.test.mts
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import type { TestContext } from "node:test";
import "reflect-metadata";
import { EventEmitter2 } from "@nestjs/event-emitter";
import { Test } from "@nestjs/testing";
import { AppModule } from "../src/app.module.mts";
import { TransactionManager } from "../src/data/transaction.mts";
import { OrdersService } from "../src/orders/orders.service.mts";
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
  // The logger and the repository are interfaces, so both compile to Object; the
  // transaction manager and the event emitter are classes.
  assert.deepEqual(types, [Object, Object, TransactionManager, EventEmitter2]);
});

// AppModule over an adapter other than the file store: no StoreModule, so no folder.
async function compileWith(t: TestContext, dir: string, options: object) {
  const env = { API_TOKEN: TOKEN, DATA_DIR: dir };
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule.register({ env, ...options })],
  }).compile();
  t.after(() => moduleRef.close());
  return moduleRef;
}

test("adapter memory opens no order store: no data folder", async (t) => {
  const dir = path.join(await tempDir(t), "orders");
  await compileWith(t, dir, { adapter: "memory" });
  assert.equal(existsSync(dir), false);
});

test("adapter sqlite opens the file it is given, not another", async (t) => {
  const root = await tempDir(t);
  const file = path.join(root, "orders.sqlite");
  const options = { adapter: "sqlite", sqliteFile: file };
  await compileWith(t, path.join(root, "orders"), options);
  assert.equal(existsSync(file), true);
});
