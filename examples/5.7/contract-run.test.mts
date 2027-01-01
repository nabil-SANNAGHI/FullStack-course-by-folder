// file: examples/5.7/contract-run.test.mts
// The one suite against the fake, the file adapter and the SQL adapter: 27 tests.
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
import { describeOrderRepository } from "./order-contract.mts";
import { createSqliteAdapter } from "./sqlite-adapter.mts";

describeOrderRepository("fake", async (_t, tenant) => createMemoryAdapter({ tenant }));

describeOrderRepository("file", async (t, tenant) => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "contract-"));
  const store = await openOrderStore(dir);
  t.after(async () => {
    await store.close();
    await rm(dir, { recursive: true, force: true });
  });
  const lines = () => createReadStream(path.join(dir, LOG_NAME));
  return createFileAdapter({ store, lines, tenant });
});

describeOrderRepository("sqlite", async (t, tenant) => {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  return createSqliteAdapter({ db, tenant });
});
