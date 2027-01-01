// file: acme-orders/api-nest/test/store-exports.test.mts
import assert from "node:assert/strict";
import { createInterface } from "node:readline";
import { Readable } from "node:stream";
import { test } from "node:test";
import { Test } from "@nestjs/testing";
import type { OrderStore } from "../../server/src/store/file-store.mts";
import { CoreModule } from "../src/core/core.module.mts";
import { StoreModule } from "../src/store/store.module.mts";
import type { ExportLines } from "../src/store/store.module.mts";
import { EXPORT_LINES, ORDER_STORE } from "../src/tokens.mts";
import { TOKEN, memoryStore, order, tempDir } from "./helpers.mts";

const limit = { timeout: 30_000 };

async function lines(input: Readable): Promise<string[]> {
  const found: string[] = [];
  for await (const line of createInterface({ input })) found.push(line);
  return found;
}

test("owning: EXPORT_LINES reads the log of DATA_DIR, one line per put", limit,
  async (t) => {
    const env = { API_TOKEN: TOKEN, DATA_DIR: await tempDir(t) };
    const moduleRef = await Test.createTestingModule({
      imports: [CoreModule.forRoot({ env }), StoreModule.forRoot()],
    }).compile();
    t.after(() => moduleRef.close());
    const store = moduleRef.get<OrderStore>(ORDER_STORE);
    await store.put(order("PO-1"));
    await store.put(order("PO-2"));
    const exportLines = moduleRef.get<ExportLines>(EXPORT_LINES);
    const rows = await lines(exportLines());
    const refs = rows.map((row) => (JSON.parse(row) as { ref: string }).ref);
    assert.deepEqual(refs, ["PO-1", "PO-2"]);
  });

test("borrowed: the given function is the export, and no function fails late", limit,
  async (t) => {
    const given: ExportLines = () => Readable.from(['{"ref":"X"}\n']);
    const store = memoryStore();
    const withLines = await Test.createTestingModule({
      imports: [StoreModule.forRoot({ store, exportLines: given })],
    }).compile();
    t.after(() => withLines.close());
    assert.equal(withLines.get(EXPORT_LINES), given);
    assert.deepEqual(await lines(given()), ['{"ref":"X"}']);
    const without = await Test.createTestingModule({
      imports: [StoreModule.forRoot({ store })],
    }).compile(); // boots: only the export fails
    t.after(() => without.close());
    assert.throws(() => without.get<ExportLines>(EXPORT_LINES)(), /needs exportLines/);
  });
