// file: acme-orders/api-nest/test/tenant-isolation.test.mts
// One tenant never reads or changes another's orders: through the whole pipeline (the
// guard resolves, the store prefixes), and directly on the tenant's orders. Every
// assertion on a list asserts it is not empty, so a leak that returns nothing cannot
// pass (Section 5.6.10).
import "reflect-metadata";
import assert from "node:assert/strict";
import { createInterface } from "node:readline";
import { Readable } from "node:stream";
import { test } from "node:test";
import type { TestContext } from "node:test";
import { Test } from "@nestjs/testing";
import { CoreModule } from "../src/core/core.module.mts";
import { OrdersModule } from "../src/orders/orders.module.mts";
import { OrdersService } from "../src/orders/orders.service.mts";
import { StoreModule } from "../src/store/store.module.mts";
import { TenantContext } from "../src/tenant/tenant-context.mts";
import { TenantOrders } from "../src/tenant/tenant-orders.mts";
import { EXPORT_LINES, ORDER_STORE } from "../src/tokens.mts";
import { TOKEN, memoryStore, order } from "./helpers.mts";
import { acme, globex, startTenanted } from "./tenant-helpers.mts";

const limit = { timeout: 30_000 };
type Headers = Record<string, string>;

const post = (base: string, headers: Headers, body: unknown) =>
  fetch(`${base}/orders`, {
    method: "POST",
    body: JSON.stringify(body),
    headers: { "content-type": "application/json", ...headers },
  });

const get = (base: string, ref: string, headers: Headers) =>
  fetch(`${base}/orders/${ref}`, { headers });

async function ndjson(res: Response): Promise<string[]> {
  const found: string[] = [];
  const input = Readable.fromWeb(res.body as never);
  for await (const line of createInterface({ input })) found.push(line);
  return found;
}

const refOf = (line: string) => (JSON.parse(line) as { ref: string }).ref;

test("an order of one tenant is a 404 for the other, and found by its own", limit,
  async (t) => {
    const { base } = await startTenanted(t);
    assert.equal((await post(base, acme, order("PO-1"))).status, 201);
    assert.equal((await get(base, "PO-1", acme)).status, 200);
    // 404, not 403: a refusal would say that the order exists
    assert.equal((await get(base, "PO-1", globex)).status, 404);
  });

test("the same ref in two tenants is two orders: no overwrite", limit, async (t) => {
  const { base } = await startTenanted(t);
  await post(base, acme, { ...order("PO-2"), currency: "EUR" });
  await post(base, globex, { ...order("PO-2"), currency: "GBP" });
  const a = (await (await get(base, "PO-2", acme)).json()) as { currency: string };
  const g = (await (await get(base, "PO-2", globex)).json()) as { currency: string };
  assert.deepEqual([a.currency, g.currency], ["EUR", "GBP"]);
});

test("the list and the export hold only the caller's orders, and are not empty", limit,
  async (t) => {
    const { base } = await startTenanted(t);
    for (const ref of ["A-1", "A-2"]) await post(base, acme, order(ref));
    await post(base, globex, order("G-1"));
    const res = await fetch(`${base}/orders`, { headers: globex });
    const list = (await res.json()) as { items: { ref: string }[] };
    assert.deepEqual(list.items.map((o) => o.ref), ["G-1"]);
    const lines = await ndjson(await fetch(`${base}/orders/export`, { headers: acme }));
    assert.deepEqual(lines.map(refOf), ["A-1", "A-2"]);
    // t-globex's token is staff too: its own export is its one order
    const mine = await ndjson(await fetch(`${base}/orders/export`, { headers: globex }));
    assert.deepEqual(mine.map(refOf), ["G-1"]);
  });

test("a body that names another tenant does not choose the tenant", limit, async (t) => {
  const { base } = await startTenanted(t);
  // the body's tenantId is data of the supplier order, never authority
  const res = await post(base, acme, { ...order("PO-3"), tenantId: "t-globex" });
  assert.equal(res.status, 201);
  assert.equal((await get(base, "PO-3", globex)).status, 404);
  assert.equal((await get(base, "PO-3", acme)).status, 200);
});

test("40 interleaved requests of two tenants each see only their own", limit,
  async (t) => {
    const { base } = await startTenanted(t);
    const jobs = Array.from({ length: 40 }, async (_, i) => {
      const [mine, other] = i % 2 === 0 ? [acme, globex] : [globex, acme];
      const ref = `X-${i}`;
      await post(base, mine, order(ref));
      const own = await get(base, ref, mine);
      const theirs = await get(base, ref, other);
      return own.status === 200 && theirs.status === 404;
    });
    assert.equal((await Promise.all(jobs)).filter(Boolean).length, 40);
  });

// Direct: no HTTP, so the tenant is set by hand and a pair of ids where one starts with
// the other ("t-a", "t-ab") is possible, which no stub token gives.
async function direct(t: TestContext) {
  const moduleRef = await Test.createTestingModule({
    imports: [
      CoreModule.forRoot({ env: { API_TOKEN: TOKEN } }),
      StoreModule.forRoot({ store: memoryStore(), exportLines: () => Readable.from([]) }),
      OrdersModule,
    ],
  }).compile();
  t.after(() => moduleRef.close());
  const tenants = moduleRef.get(TenantContext);
  const orders = moduleRef.get(TenantOrders);
  const as = <T,>(id: string, fn: () => T): T =>
    tenants.run(() => {
      tenants.resolve(id);
      return fn();
    });
  return { as, orders };
}

test("a tenant id that starts with another's does not see its orders", limit,
  async (t) => {
    const { as, orders } = await direct(t);
    await as("t-ab", () => orders.put(order("PO-5")));
    assert.equal(as("t-a", () => orders.get("PO-5")), undefined);
    assert.equal(as("t-a", () => orders.get("bPO-5")), undefined);
    assert.equal(as("t-ab", () => orders.get("PO-5"))?.ref, "PO-5");
  });

test("outside a tenant, every read and write fails closed", limit, async (t) => {
  const { orders } = await direct(t);
  const closed = { name: "TenantNotResolvedError" };
  assert.throws(() => orders.get("PO-1"), closed);
  await assert.rejects(async () => orders.put(order("PO-1")), closed);
  assert.throws(() => orders.exportLines(), closed);
});

test("only TenantOrders injects the raw store", limit, () => {
  const raw = [ORDER_STORE, EXPORT_LINES];
  const classes = [TenantOrders, OrdersService];
  const injectors = classes.filter((cls) => {
    const self = (Reflect.getMetadata("self:paramtypes", cls) ?? []) as {
      param: unknown;
    }[];
    return self.some((p) => raw.includes(p.param as symbol));
  }).map((cls) => cls.name);
  assert.deepEqual(injectors, ["TenantOrders"]);
});
