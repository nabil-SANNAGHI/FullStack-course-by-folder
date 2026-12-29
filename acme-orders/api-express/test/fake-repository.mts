// file: acme-orders/api-express/test/fake-repository.mts
// A repository written by hand for tests (Section 5.2.9): a Map, whose insertion order
// is the position (an update keeps its place), the same list rule as the store's,
// counters for what was called, and an optional failure for put or the export. Not a
// *.test.mts file, so the runner does not run it.
import { Readable } from "node:stream";
import type { SupplierOrder } from "acme-orders";
import type { OrderRepository, Positioned } from "../src/orders/repository.mts";

export interface Failures {
  readonly put?: Error;
  readonly exportLines?: Error;
}

export interface Calls {
  get: number;
  put: number;
  list: number;
  exportLines: number;
}

export interface FakeRepository extends OrderRepository {
  readonly calls: Calls;
}

export function createFakeRepository(
  seed: readonly SupplierOrder[] = [],
  failures: Failures = {},
): FakeRepository {
  const orders = new Map<string, SupplierOrder>(seed.map((o) => [o.ref, o]));
  const calls: Calls = { get: 0, put: 0, list: 0, exportLines: 0 };
  return {
    calls,
    get(ref) {
      calls.get++;
      return orders.get(ref);
    },
    async put(order) {
      calls.put++;
      if (failures.put !== undefined) throw failures.put;
      orders.set(order.ref, order);
    },
    async list(afterPosition, limit) {
      calls.list++;
      const all: Positioned[] = [...orders.values()]
        .map((order, i) => ({ position: i + 1, order }));
      const rest = all.filter((e) => e.position > afterPosition);
      const items = rest.slice(0, limit);
      return { items, more: items.length < rest.length };
    },
    exportLines() {
      calls.exportLines++;
      const lines = [...orders.values()].map((o) => `${JSON.stringify(o)}\n`);
      if (failures.exportLines === undefined) return Readable.from(lines);
      const error = failures.exportLines;
      return new Readable({
        read() {
          this.destroy(error);
        },
      });
    },
  };
}
