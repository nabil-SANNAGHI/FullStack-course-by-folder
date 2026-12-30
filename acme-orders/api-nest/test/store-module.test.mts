// file: acme-orders/api-nest/test/store-module.test.mts
import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { test } from "node:test";
import { setTimeout as sleep } from "node:timers/promises";
import { Test } from "@nestjs/testing";
import type { OrderStore } from "../../server/src/store/file-store.mts";
import { CoreModule } from "../src/core/core.module.mts";
import { StoreModule } from "../src/store/store.module.mts";
import { ORDER_STORE } from "../src/tokens.mts";
import { TOKEN, memoryStore, order, tempDir } from "./helpers.mts";

const owning = (dir: string) => ({
  imports: [CoreModule.forRoot({ env: { API_TOKEN: TOKEN, DATA_DIR: dir } }),
    StoreModule.forRoot()],
});

test("owning: opens the store from DATA_DIR and close() closes it", async (t) => {
  const moduleRef = await Test.createTestingModule(owning(await tempDir(t))).compile();
  const store = moduleRef.get<OrderStore>(ORDER_STORE);
  await store.put(order("PO-1"));
  assert.equal(store.get("PO-1")?.ref, "PO-1");
  await moduleRef.close();
  await assert.rejects(store.put(order("PO-2")), /the order store is closed/);
});

test("borrowed: the given store is used and close() leaves it open", async () => {
  let closes = 0;
  const store: OrderStore = { ...memoryStore(), close: async () => void (closes += 1) };
  const moduleRef = await Test.createTestingModule({
    imports: [StoreModule.forRoot({ store })],
  }).compile();
  assert.equal(moduleRef.get(ORDER_STORE), store);
  await moduleRef.close();
  assert.equal(closes, 0);
  await store.close(); // the caller owns it, and closes it once
  assert.equal(closes, 1);
});

test("owning: a DATA_DIR that is a file makes compile() reject", async (t) => {
  const file = path.join(await tempDir(t), "not-a-folder");
  await writeFile(file, "x");
  await assert.rejects(Test.createTestingModule(owning(file)).compile());
});

test("owning: close() waits until the store has closed", async (t) => {
  let closed = false;
  const slow: OrderStore = {
    ...memoryStore(),
    close: async () => {
      await sleep(30);
      closed = true;
    },
  };
  const moduleRef = await Test.createTestingModule(owning(await tempDir(t)))
    .overrideProvider(ORDER_STORE)
    .useValue(slow)
    .compile();
  await moduleRef.close();
  assert.equal(closed, true);
});
