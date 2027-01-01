// file: examples/5.7/exercises/ex-delete/check-delete.mts
// Usage: see run-all.sh. SOLUTION=1 checks solutions/ex-delete.
import { createInterface } from "node:readline";
import { DatabaseSync } from "node:sqlite";
import type { SupplierOrder } from "../../../../acme-orders/src/index.mts";
import { order } from "../../../../acme-orders/api-nest/test/helpers.mts";
import { finish, load, test } from "../harness.mts";

type Exercise = typeof import("./delete.mts");
type Repo = import("./delete.mts").DeletableRepository;
const mod = await load<Exercise>(import.meta.dirname, "delete.mjs");

interface Kit {
  readonly repo: Repo;
  readonly as: <T,>(id: string, fn: () => Promise<T>) => Promise<T>;
  readonly db?: DatabaseSync;
}
function memory(): Kit {
  let current = "";
  const repo = mod.createMemoryAdapter({ tenant: () => current });
  return { repo, as: tenantSwitch((id) => (current = id)) };
}
function sql(): Kit {
  let current = "";
  const db = new DatabaseSync(":memory:");
  const repo = mod.createSqliteAdapterWithDelete({ db, tenant: () => current });
  return { repo, db, as: tenantSwitch((id) => (current = id)) };
}
function tenantSwitch(set: (id: string) => string) {
  return async <T,>(id: string, fn: () => Promise<T>): Promise<T> => {
    set(id);
    try {
      return await fn();
    } finally {
      set("");
    }
  };
}
const refs = async (k: Kit, id: string): Promise<string[]> =>
  (await k.as(id, () => k.repo.list(0, 50))).items.map((e) => e.order.ref);
const exported = async (k: Kit, id: string): Promise<string[]> => {
  const found: string[] = [];
  await k.as(id, async () => {
    for await (const text of createInterface({ input: k.repo.exportLines() })) {
      found.push((JSON.parse(text) as SupplierOrder).ref);
    }
  });
  return found;
};

for (const [name, make] of [["fake", memory], ["sql", sql]] as const) {
  await test(`${name}: delete answers true for a stored order, false for the rest`,
    async () => {
      const k = make();
      await k.as("t-a", () => k.repo.put(order("PO-1")));
      return (await k.as("t-a", () => k.repo.delete("PO-1"))) === true
        && (await k.as("t-a", () => k.repo.delete("PO-1"))) === false
        && (await k.as("t-a", () => k.repo.delete("NEVER"))) === false;
    });
  await test(`${name}: a deleted order is gone from get, list and the export`,
    async () => {
      const k = make();
      for (const ref of ["A", "B", "C"]) await k.as("t-a", () => k.repo.put(order(ref)));
      await k.as("t-a", () => k.repo.delete("B"));
      return (await k.as("t-a", () => k.repo.get("B"))) === undefined
        && (await k.as("t-a", () => k.repo.get("C")))?.ref === "C"
        && (await refs(k, "t-a")).join() === "A,C"
        && (await exported(k, "t-a")).join() === "A,C";
    });
  await test(`${name}: other orders keep their positions, new ones come last`,
    async () => {
      const k = make();
      for (const ref of ["A", "B", "C"]) await k.as("t-a", () => k.repo.put(order(ref)));
      const before = (await k.as("t-a", () => k.repo.list(0, 50))).items;
      await k.as("t-a", () => k.repo.delete("A"));
      await k.as("t-a", () => k.repo.put(order("D")));
      const after = (await k.as("t-a", () => k.repo.list(0, 50))).items;
      const at = (items: typeof before, ref: string) =>
        items.find((e) => e.order.ref === ref)?.position;
      const positions = after.map((e) => e.position);
      const past = await k.as("t-a", () => k.repo.list(at(after, "B") ?? -1, 50));
      const exact = await k.as("t-a", () => k.repo.list(0, 3));
      const short = await k.as("t-a", () => k.repo.list(0, 2));
      return after.map((e) => e.order.ref).join() === "B,C,D"
        && past.items.map((e) => e.order.ref).join() === "C,D"
        && exact.more === false && short.more === true
        && at(after, "B") === at(before, "B") && at(after, "C") === at(before, "C")
        && new Set(positions).size === 3
        && positions.join() === [...positions].sort((a, b) => a - b).join();
    });
  await test(`${name}: an update after a delete keeps the order's place`, async () => {
    const k = make();
    for (const ref of ["A", "B", "C"]) await k.as("t-a", () => k.repo.put(order(ref)));
    const before = (await k.as("t-a", () => k.repo.list(0, 50))).items;
    await k.as("t-a", () => k.repo.delete("A"));
    await k.as("t-a", () => k.repo.put({ ...order("B"), currency: "GBP" }));
    const after = (await k.as("t-a", () => k.repo.list(0, 50))).items;
    return after.map((e) => e.order.ref).join() === "B,C"
      && after[0]?.order.currency === "GBP" && after[0].position === before[1]?.position;
  });
  await test(`${name}: an order stored again after a delete goes last`, async () => {
    const k = make();
    for (const ref of ["A", "B"]) await k.as("t-a", () => k.repo.put(order(ref)));
    await k.as("t-a", () => k.repo.delete("A"));
    await k.as("t-a", () => k.repo.put({ ...order("A"), currency: "GBP" }));
    return (await refs(k, "t-a")).join() === "B,A"
      && (await k.as("t-a", () => k.repo.get("A")))?.currency === "GBP";
  });
  await test(`${name}: a tenant deletes only its own order of that ref`, async () => {
    const k = make();
    await k.as("t-a", () => k.repo.put(order("PO-1")));
    await k.as("t-b", () => k.repo.put({ ...order("PO-1"), currency: "GBP" }));
    const other = await k.as("t-c", () => k.repo.delete("PO-1"));
    const mineB = await k.as("t-b", () => k.repo.delete("PO-1"));
    return other === false && mineB === true
      && (await k.as("t-a", () => k.repo.get("PO-1")))?.currency === "EUR"
      && (await k.as("t-b", () => k.repo.get("PO-1"))) === undefined;
  });
  await test(`${name}: an id that starts with another's deletes nothing`, async () => {
    const k = make();
    await k.as("t-ab", () => k.repo.put(order("PO-5")));
    return (await k.as("t-a", () => k.repo.delete("PO-5"))) === false
      && (await refs(k, "t-ab")).join() === "PO-5";
  });
}
await test("sql: the order's lines are deleted with it", async () => {
  const k = sql();
  const two = { ...order("L"), lines: [
    { sku: "MUG", quantity: 2, unitPrice: "9.50" },
    { sku: "CUP", quantity: 1, unitPrice: "3" },
  ] };
  await k.as("t-a", () => k.repo.putAll([two, order("M")]));
  const count = (): number => Number((k.db?.prepare(
    "SELECT count(*) AS n FROM order_lines").get() ?? {})["n"]);
  const before = count();
  await k.as("t-a", () => k.repo.delete("L"));
  return before === 3 && count() === 1;
});
await test("sql: a failure inside delete leaves the order and its lines", async () => {
  const k = sql();
  const db = k.db as DatabaseSync;
  const two = { ...order("L"), lines: [
    { sku: "MUG", quantity: 2, unitPrice: "9.50" },
    { sku: "CUP", quantity: 1, unitPrice: "3" },
  ] };
  await k.as("t-a", () => k.repo.put(two));
  // the engine refuses the second delete, after the first one has run
  db.exec(`CREATE TRIGGER stop BEFORE DELETE ON orders
    BEGIN SELECT RAISE(ABORT, 'x'); END`);
  const failed = await k.as("t-a", () => k.repo.delete("L"))
    .then(() => false, () => true);
  const left = Number((db.prepare(
    "SELECT count(*) AS n FROM order_lines").get() ?? {})["n"]);
  return failed && db.isTransaction === false && left === 2
    && (await k.as("t-a", () => k.repo.get("L")))?.lines.length === 2;
});
finish(
  "delete works on the fake and the SQL adapter, tenants apart",
  "ex-delete: add delete(ref) to the fake and the SQL adapter",
);
