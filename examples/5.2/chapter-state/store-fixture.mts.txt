// file: acme-orders/api-contract/store-fixture.mts
// One fixture for every implementation of the order API: a real file store in a
// temporary folder, and the export read from that store's log.
import { createReadStream } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import type { OrderServerOptions } from "../server/src/http/http-server.mts";
import { LOG_NAME, openOrderStore } from "../server/src/store/file-store.mts";

export interface TempStore {
  readonly options: OrderServerOptions;
  dispose(): Promise<void>;
}

export async function openTempStore(): Promise<TempStore> {
  const dir = await mkdtemp(path.join(os.tmpdir(), "order-api-"));
  const store = await openOrderStore(dir);
  return {
    options: {
      store,
      exportLines: () => createReadStream(path.join(dir, LOG_NAME)),
    },
    async dispose() {
      await store.close();
      await rm(dir, { recursive: true, force: true });
    },
  };
}
