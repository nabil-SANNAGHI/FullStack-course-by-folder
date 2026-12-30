// file: acme-orders/api-nest/test/helpers.mts
// Shared by the three test files: an order, a temporary folder, a fake store and the
// environment a test sets for the providers that read process.env.
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import type { TestContext } from "node:test";
import type { SupplierOrder } from "acme-orders";
import type { OrderStore } from "../../server/src/store/file-store.mts";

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

// Sets variables for one test and restores the old values when it ends.
export function setEnv(t: TestContext, values: Record<string, string>): void {
  for (const [name, value] of Object.entries(values)) {
    const before = process.env[name];
    process.env[name] = value;
    t.after(() => {
      if (before === undefined) delete process.env[name];
      else process.env[name] = before;
    });
  }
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
