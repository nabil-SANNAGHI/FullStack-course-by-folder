// file: examples/5.7/port-feature.mts
// One feature function, written once against the port, and two adapters that keep
// orders in different ways. The feature never learns which one it got.
import { Readable } from "node:stream";
import { setImmediate as tick } from "node:timers/promises";
import { makeOrder, tenantOf } from "./order-cut.mts";
import type { SupplierOrder } from "./order-cut.mts";
import type { OrderRepository } from "./order-repository.mts";

// The feature: depends on the port only (no store, no key format, no file name).
async function total(repo: OrderRepository, ref: string): Promise<string> {
  const order = await repo.get(ref);
  if (order === undefined) return `${ref}: not found`;
  const sum = order.lines.reduce((n, l) => n + l.quantity * Number(l.unitPrice), 0);
  return `${ref}: ${sum.toFixed(2)} ${order.currency}`;
}

// Adapter 1: orders in a Map, one per tenant.
function memoryAdapter(): OrderRepository {
  const byTenant = new Map<string, Map<string, SupplierOrder>>();
  const mine = (): Map<string, SupplierOrder> => {
    const found = byTenant.get(tenantOf()) ?? new Map<string, SupplierOrder>();
    byTenant.set(tenantOf(), found);
    return found;
  };
  const putAll = async (orders: readonly SupplierOrder[]): Promise<void> => {
    for (const o of orders) mine().set(o.ref, o);
  };
  return {
    get: async (ref) => mine().get(ref),
    put: (order) => putAll([order]),
    putAll,
    async list(afterPosition, limit) {
      const all = [...mine().values()].map((order, i) => ({ position: i + 1, order }));
      const rest = all.filter((e) => e.position > afterPosition);
      return { items: rest.slice(0, limit), more: rest.length > limit };
    },
    exportLines: () =>
      Readable.from([...mine().values()].map((o) => `${JSON.stringify(o)}\n`)),
  };
}

// Adapter 2: JSON text rows keyed "<tenant>:<ref>" and one event-loop turn per call,
// the way a driver answers (a stand-in for a real database, which is 5.7.5).
function rowAdapter(): OrderRepository {
  const rows = new Map<string, string>();
  const key = (ref: string): string => `${tenantOf()}:${ref}`;
  const mine = (): SupplierOrder[] =>
    [...rows]
      .filter(([k]) => k.startsWith(`${tenantOf()}:`))
      .map(([, v]) => JSON.parse(v) as SupplierOrder);
  const putAll = async (orders: readonly SupplierOrder[]): Promise<void> => {
    await tick();
    for (const o of orders) rows.set(key(o.ref), JSON.stringify(o));
  };
  return {
    async get(ref) {
      await tick();
      const row = rows.get(key(ref));
      return row === undefined ? undefined : (JSON.parse(row) as SupplierOrder);
    },
    put: (order) => putAll([order]),
    putAll,
    async list(afterPosition, limit) {
      await tick();
      const all = mine().map((order, i) => ({ position: i + 1, order }));
      const rest = all.filter((e) => e.position > afterPosition);
      return { items: rest.slice(0, limit), more: rest.length > limit };
    },
    exportLines: () => Readable.from(mine().map((o) => `${JSON.stringify(o)}\n`)),
  };
}

const adapters = [["memory", memoryAdapter()], ["rows", rowAdapter()]] as const;
for (const [name, repo] of adapters) {
  await repo.putAll([makeOrder("PO-1"), makeOrder("PO-2"), makeOrder("PO-3")]);
  console.log(name, await total(repo, "PO-2"), await total(repo, "PO-9"));
  let after = 0;
  for (;;) {
    const page = await repo.list(after, 2);
    const refs = page.items.map((e) => e.order.ref);
    console.log(name, "page after", after, "->", refs, page.more);
    if (!page.more) break;
    after = page.items.at(-1)?.position ?? after;
  }
}
