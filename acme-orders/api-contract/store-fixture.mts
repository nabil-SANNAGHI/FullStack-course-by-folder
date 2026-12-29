// file: acme-orders/api-contract/store-fixture.mts
// One fixture for every implementation of the order API: a real file store in a
// temporary folder, and the export read from that store's log. A scenario says how the
// fixture breaks, so each implementation gets the same failure and no case knows how
// to make one: a small body limit, a store whose put rejects, an export that fails.
import { createReadStream } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { Readable } from "node:stream";
import type { OrderServerOptions } from "../server/src/http/http-server.mts";
import { LOG_NAME, openOrderStore } from "../server/src/store/file-store.mts";
import type { OrderStore } from "../server/src/store/file-store.mts";
import type { Scenario } from "./order-api.suite.mts";

export interface TempStore {
  readonly options: OrderServerOptions;
  dispose(): Promise<void>;
}

// One NDJSON line, then an error: the status line and the first line are already on
// the wire when the stream fails.
async function* oneLineThenError(): AsyncGenerator<string> {
  yield '{"ref":"PO-1"}\n';
  throw new Error("disk read failed");
}

export async function openTempStore(scenario: Scenario = "normal"): Promise<TempStore> {
  const dir = await mkdtemp(path.join(os.tmpdir(), "order-api-"));
  const real = await openOrderStore(dir);
  const store = scenario === "failing-put"
    ? Object.create(real, {
      put: { value: () => Promise.reject(new Error("disk full")) },
    }) as OrderStore
    : real;
  return {
    options: {
      store,
      exportLines: scenario === "failing-export"
        ? () => Readable.from(oneLineThenError())
        : () => createReadStream(path.join(dir, LOG_NAME)),
      ...(scenario === "small-limit" ? { bodyLimit: 64 } : {}),
    },
    async dispose() {
      await real.close();
      await rm(dir, { recursive: true, force: true });
    },
  };
}
