// file: acme-orders/api-nest/test/helpers.mts
// Shared by the test files: an order, a temporary folder, a fake store and a logger
// whose rows a test can read.
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import type { TestContext } from "node:test";
import type { SupplierOrder } from "acme-orders";
import { createLogger } from "../../server/src/log/logger.mts";
import type { Logger } from "../../server/src/log/logger.mts";
import type { OrderStore } from "../../server/src/store/file-store.mts";

export type Row = Record<string, unknown>;

export const TOKEN = "a-test-token-of-20-chars-or-more";

export function order(ref: string): SupplierOrder {
  return {
    ref,
    tenantId: "t1",
    currency: "EUR",
    lines: [{ sku: "MUG", quantity: 1, unitPrice: "9.50" }],
  };
}

// A folder that the test removes when it ends, whatever the result.
export async function tempDir(t: TestContext): Promise<string> {
  const dir = await mkdtemp(path.join(tmpdir(), "api-nest-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  return dir;
}

// A logger whose rows (parsed JSON) a test reads: nothing goes to the standard output.
export function rowsLogger(): { readonly logger: Logger; readonly rows: Row[] } {
  const rows: Row[] = [];
  const sink = (line: string) => void rows.push(JSON.parse(line) as Row);
  const logger = createLogger({ sink });
  return { logger, rows };
}

// An in-memory store: no file, so a test that uses it cannot touch the disk.
export function memoryStore(failWith?: Error): OrderStore {
  const orders = new Map<string, SupplierOrder>();
  return {
    size: 0,
    logSize: 0,
    repairedTail: false,
    get: (ref) => orders.get(ref),
    put: async (next) => {
      if (failWith !== undefined) throw failWith;
      orders.set(next.ref, next);
    },
    compact: async () => {},
    close: async () => {},
    [Symbol.asyncDispose]: async () => {},
  };
}
