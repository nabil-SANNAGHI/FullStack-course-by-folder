// file: examples/5.7/solutions/ex-tenant-test/tenant-test.mts
// Solution of examples/5.7/exercises/ex-tenant-test/tenant-test.mts.
import { createInterface } from "node:readline";
import type { SupplierOrder } from "../../../../acme-orders/src/index.mts";
import type { Make } from "../../exercises/ex-tenant-test/variants.mts";

const one = (ref: string): SupplierOrder => ({
  ref, tenantId: "t1", currency: "EUR",
  lines: [{ sku: "MUG", quantity: 1, unitPrice: "9.50" }],
});

export async function isolated(make: Make): Promise<boolean> {
  let current = "";
  const repo = make(() => current);
  const as = async <T,>(id: string, fn: () => Promise<T>): Promise<T> => {
    current = id;
    try {
      return await fn();
    } finally {
      current = "";
    }
  };
  const refs = async (id: string): Promise<string[]> =>
    (await as(id, () => repo.list(0, 10))).items.map((e) => e.order.ref);
  const exported = (id: string): Promise<string[]> => as(id, async () => {
    const found: string[] = [];
    for await (const text of createInterface({ input: repo.exportLines() })) {
      found.push((JSON.parse(text) as SupplierOrder).ref);
    }
    return found;
  });
  await as("t-a", () => repo.put(one("PO-1")));
  await as("t-ab", () => repo.put(one("PO-2")));
  // another tenant sees none of it
  if ((await as("t-b", () => repo.get("PO-1"))) !== undefined) return false;
  if ((await refs("t-b")).length !== 0) return false;
  if ((await exported("t-b")).length !== 0) return false;
  // the id that is the start of another's sees only its own
  return (await refs("t-a")).join() === "PO-1"
    && (await exported("t-a")).join() === "PO-1";
}
