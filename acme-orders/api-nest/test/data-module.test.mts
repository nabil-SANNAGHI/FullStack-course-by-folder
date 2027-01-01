// file: acme-orders/api-nest/test/data-module.test.mts
// DataModule.register({ adapter }): the host picks the adapter, the feature cannot tell.
import "reflect-metadata";
import assert from "node:assert/strict";
import { test } from "node:test";
import type { DatabaseSync } from "node:sqlite";
import { Test } from "@nestjs/testing";
import { CoreModule } from "../src/core/core.module.mts";
import { DataModule, SQLITE_DB } from "../src/data/data.module.mts";
import type { AdapterName } from "../src/data/data.module.mts";
import { OrdersModule } from "../src/orders/orders.module.mts";
import { OrdersService } from "../src/orders/orders.service.mts";
import { ORDER_ADAPTER } from "../src/tokens.mts";
import { TOKEN, order } from "./helpers.mts";
import { acme, globex, startTenanted } from "./tenant-helpers.mts";

const limit = { timeout: 30_000 };
const json = { "content-type": "application/json" };

for (const adapter of ["file", "memory", "sqlite"] as const satisfies AdapterName[]) {
  test(`${adapter}: the same HTTP behaviour, two tenants apart`, limit, async (t) => {
    const { base } = await startTenanted(t, {}, adapter);
    const body = JSON.stringify({ ...order("PO-1"), currency: "GBP" });
    const headers = { ...json, ...acme };
    const placed = await fetch(`${base}/orders`, { method: "POST", body, headers });
    assert.equal(placed.status, 201);
    const mine = await fetch(`${base}/orders/PO-1`, { headers: acme });
    assert.equal(((await mine.json()) as { currency: string }).currency, "GBP");
    assert.equal((await fetch(`${base}/orders/PO-1`, { headers: globex })).status, 404);
    const list = await fetch(`${base}/orders`, { headers: acme });
    const items = ((await list.json()) as { items: { ref: string }[] }).items;
    assert.deepEqual(items.map((o) => o.ref), ["PO-1"]);
  });
}

test("the sqlite connection is closed when the application closes", limit, async (t) => {
  const { moduleRef } = await startTenanted(t, {}, "sqlite");
  const db = moduleRef.get<DatabaseSync>(SQLITE_DB);
  assert.equal(db.isOpen, true);
  await moduleRef.close();
  assert.equal(db.isOpen, false);
});

test("a test replaces the adapter by its token, and the feature uses the double", limit,
  async () => {
    const seen: string[] = [];
    const double = {
      get: async (ref: string) => {
        seen.push(ref);
        return undefined;
      },
      put: async () => {},
      putAll: async () => {},
      list: async () => ({ items: [], more: false }),
      exportLines: () => {
        throw new Error("not used");
      },
    };
    const moduleRef = await Test.createTestingModule({
      imports: [CoreModule.forRoot({ env: { API_TOKEN: TOKEN } }),
        DataModule.register({ adapter: "memory" }), OrdersModule],
    }).overrideProvider(ORDER_ADAPTER).useValue(double).compile();
    assert.equal(await moduleRef.get(OrdersService).find("PO-9"), undefined);
    assert.deepEqual(seen, ["PO-9"]);
    await moduleRef.close();
  });

test("the file adapter without a store module fails at boot, naming the token", limit,
  async () => {
    await assert.rejects(Test.createTestingModule({
      imports: [CoreModule.forRoot({ env: { API_TOKEN: TOKEN } }),
        DataModule.register({ adapter: "file" })],
    }).compile(), /ORDER_STORE/);
  });
