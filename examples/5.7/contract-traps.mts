// file: examples/5.7/contract-traps.mts
// Two contract mistakes, run on purpose. (1) A positions rule written as "consecutive":
// the SQL adapter's sequence skips the number an update used (Section 5.7.5). (2) A
// "list holds only my orders" check that loops over the items: an adapter that lists
// nothing passes it, because the loop body never runs.
import { createReadStream } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import {
  LOG_NAME, openOrderStore,
} from "../../acme-orders/server/src/store/file-store.mts";
import { createFileAdapter } from "./file-adapter.mts";
import { createMemoryAdapter } from "./memory-adapter.mts";
import { makeOrder } from "./order-cut.mts";
import type { OrderRepository } from "./order-repository.mts";
import { createSqliteAdapter } from "./sqlite-adapter.mts";

const tenant = (): string => "t-a";
const dir = await mkdtemp(path.join(os.tmpdir(), "traps-"));
const store = await openOrderStore(dir);
const db = new DatabaseSync(":memory:");
const adapters: Record<string, OrderRepository> = {
  fake: createMemoryAdapter({ tenant }),
  file: createFileAdapter({
    store, tenant, lines: () => createReadStream(path.join(dir, LOG_NAME)),
  }),
  sqlite: createSqliteAdapter({ db, tenant }),
};

try {
  for (const [name, repo] of Object.entries(adapters)) {
    await repo.put(makeOrder("A"));
    await repo.put(makeOrder("B"));
    await repo.put({ ...makeOrder("A"), currency: "GBP" }); // an update
    await repo.put(makeOrder("C"));
    const { items } = await repo.list(0, 10);
    const positions = items.map((e) => e.position);
    const consecutive = positions.every((p, i) => p === i + 1);
    console.log(`${name}: positions ${positions.join(" ")} | consecutive:`, consecutive);
  }

  const nothing: OrderRepository = {
    ...createMemoryAdapter({ tenant: () => "t-b" }),
    list: async () => ({ items: [], more: false }),
  };
  await nothing.put(makeOrder("B-1"));
  const page = await nothing.list(0, 10);
  let checked = 0;
  for (const e of page.items) { // the weak check: "no order of t-a in my list"
    checked += 1;
    if (e.order.ref.startsWith("A")) throw new Error("leak");
  }
  console.log(`weak check on an adapter that lists nothing: passed, ${checked} checked`);
  console.log("strong check (my list holds B-1):", page.items.length === 1);
} finally {
  await store.close();
  db.close();
  await rm(dir, { recursive: true, force: true });
}
