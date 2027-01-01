// file: examples/5.7/file-adapter-run.mts
// Runs the file adapter over the real store of Section 4.5 in a temporary directory:
// put, update, list, export, colliding tenants, fail closed, a bad batch and a crash.
import { createReadStream } from "node:fs";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import type { SupplierOrder } from "../../acme-orders/src/index.mts";
import {
  LOG_NAME, openOrderStore,
} from "../../acme-orders/server/src/store/file-store.mts";
import type { OrderStore } from "../../acme-orders/server/src/store/file-store.mts";
import { createFileAdapter } from "./file-adapter.mts";

const order = (ref: string, quantity = 2): SupplierOrder => ({
  ref, tenantId: "acme", currency: "EUR",
  lines: [{ sku: "A-1", quantity, unitPrice: "9.50" }],
});
const drain = async (stream: AsyncIterable<unknown>): Promise<string[]> => {
  const out: string[] = [];
  for await (const chunk of stream) out.push(String(chunk).trimEnd());
  return out;
};

const dir = await mkdtemp(path.join(os.tmpdir(), "file-adapter-"));
const log = path.join(dir, LOG_NAME);
let current: string | undefined = "t-a";
const tenant = (): string => {
  if (current === undefined) throw new Error("no tenant resolved");
  return current;
};
const store = await openOrderStore(dir);
const orders = createFileAdapter({ store, lines: () => createReadStream(log), tenant });
const refs = async (): Promise<string> => {
  const page = await orders.list(0, 10);
  return page.items.map((e) => `${e.order.ref}@${e.position}`).join(" ");
};

try {
  await orders.put(order("PO-1"));
  await orders.put(order("PO-2"));
  await orders.put(order("PO-1", 5));
  console.log("get PO-1 quantity:", (await orders.get("PO-1"))?.lines[0]?.quantity);
  console.log("list:", await refs());
  const exported = await drain(orders.exportLines());
  console.log("export lines:", exported.length, "for", store.size, "orders");
  const keys = (await readFile(log, "utf8")).trim().split("\n")
    .map((text) => (JSON.parse(text) as SupplierOrder).ref);
  console.log("keys in the log:", keys.join(" "));

  current = "t-ab";
  await orders.put(order("PO-9"));
  console.log("t-ab list:", await refs());
  current = "t-a";
  console.log("t-a list:", await refs(), "| t-a get PO-9:", await orders.get("PO-9"));

  current = undefined;
  console.log("no tenant:", await orders.get("PO-1").catch((e: Error) => e.message));
  current = "t-a";

  const before = store.size;
  const bad = { ...order("PO-5"), currency: "euro" };
  const batch = [order("PO-3"), order("PO-4"), bad];
  const code = await orders.putAll(batch).catch((e: { code: string }) => e.code);
  console.log("batch with a bad third order:", code, "| stored", store.size - before);

  let calls = 0;
  const flaky: OrderStore = Object.create(store, {
    put: { value: (o: SupplierOrder) => {
      if (++calls === 2) return Promise.reject(new Error("disk full"));
      return store.put(o);
    } },
  });
  const crashing = createFileAdapter({
    store: flaky, lines: () => createReadStream(log), tenant,
  });
  const failure = await crashing.putAll([order("PO-6"), order("PO-7"), order("PO-8")])
    .catch((e: Error) => e.message);
  console.log("crash on the second put:", failure);
  console.log("list after the crash:", await refs());
} finally {
  await store.close();
  await rm(dir, { recursive: true, force: true });
}
