// file: acme-orders/api-nest/test/order-repository.contract.test.mts
// The adapter contract suite, run three times: the in-memory fake, the file store of
// Section 4.5 and node:sqlite in ":memory:".
import { createReadStream } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { LOG_NAME, openOrderStore } from "../../server/src/store/file-store.mts";
import { createFileAdapter } from "../src/data/file-adapter.mts";
import { createMemoryAdapter } from "../src/data/memory-adapter.mts";
import { createSqliteAdapter } from "../src/data/sqlite-adapter.mts";
import { tempDir } from "./helpers.mts";
import { describeOrderRepository } from "./order-repository.suite.mts";

describeOrderRepository("memory", async (_t, tenant) => ({
  repository: createMemoryAdapter({ tenant }),
}));

describeOrderRepository("file", async (t, tenant) => {
  const dir = await tempDir(t);
  const store = await openOrderStore(dir);
  t.after(() => store.close());
  const lines = () => createReadStream(path.join(dir, LOG_NAME));
  return { repository: createFileAdapter({ store, lines, tenant }) };
});

describeOrderRepository("sqlite", async (t, tenant) => {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  return { repository: createSqliteAdapter({ db, tenant }) };
});
