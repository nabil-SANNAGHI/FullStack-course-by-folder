// file: acme-orders/api-nest/test/order-stored.test.mts
// @OnEvent("order.stored"): a stored order adds a receipt job that carries its tenant; a
// unit that rolls back adds none; a job with no tenant fails for good; a listener that
// fails does not fail the request.
import "reflect-metadata";
import assert from "node:assert/strict";
import { test } from "node:test";
import { TransactionManager } from "../src/data/transaction.mts";
import { OrdersService } from "../src/orders/orders.service.mts";
import { TenantContext } from "../src/tenant/tenant-context.mts";
import { order } from "./helpers.mts";
import type { Row } from "./helpers.mts";
import { startJobs } from "./jobs-helpers.mts";
import { acme, globex } from "./tenant-helpers.mts";

const limit = { timeout: 30_000 };
const json = { "content-type": "application/json" };
const post = (base: string, path: string, body: unknown, headers: object) =>
  fetch(`${base}${path}`, { method: "POST", headers: { ...json, ...headers },
    body: JSON.stringify(body) });
const receipts = (rows: Row[]) => rows
  .filter((r) => r["msg"] === "receipt sent")
  .map((r) => [r["tenant"], r["ref"], r["lines"]]);

test("a stored order adds a receipt job; the worker finds the order in its tenant",
  limit, async (t) => {
    const { base, rows, queue } = await startJobs(t);
    assert.equal((await post(base, "/orders", order("PO-1"), acme)).status, 201);
    await queue.drain();
    assert.deepEqual(receipts(rows), [["t-acme", "PO-1", 1]]);
    assert.deepEqual(await queue.failed(), []);
  });

test("two tenants storing at once: each receipt is read in its own tenant", limit,
  async (t) => {
    const { base, rows, queue } = await startJobs(t);
    await Promise.all(["A-1", "A-2", "A-3"].flatMap((ref) => [
      post(base, "/orders", order(ref), acme),
      post(base, "/orders", order(`G${ref}`), globex),
    ]));
    await queue.drain();
    const mine = receipts(rows).map(([tenant, ref]) => `${tenant}:${ref}`).sort();
    assert.deepEqual(mine, ["t-acme:A-1", "t-acme:A-2", "t-acme:A-3",
      "t-globex:GA-1", "t-globex:GA-2", "t-globex:GA-3"]);
    assert.deepEqual(await queue.failed(), []);
  });

test("a unit that rolls back emits nothing; one that commits emits after the commit",
  limit, async (t) => {
    const { moduleRef, rows, queue } = await startJobs(t);
    const tenants = moduleRef.get(TenantContext);
    const orders = moduleRef.get(OrdersService);
    const manager = moduleRef.get(TransactionManager);
    await tenants.run(async () => {
      tenants.resolve("t-acme");
      await assert.rejects(manager.run(async () => {
        await orders.place(order("PO-9"));
        throw new Error("boom");
      }), /boom/);
      await queue.drain();
      assert.deepEqual([receipts(rows), await queue.failed()], [[], []]);
      await manager.run(async () => {
        await orders.place(order("PO-10"));
        await orders.place(order("PO-11"));
      });
    });
    await queue.drain();
    assert.deepEqual(receipts(rows).map(([, ref]) => ref).sort(), ["PO-10", "PO-11"]);
  });

test("a receipt job with no tenant fails for good and reads no tenant's data", limit,
  async (t) => {
    const { rows, queue } = await startJobs(t);
    const jobs = await Promise.all([queue.add("order-receipt", { ref: "PO-1" }),
      queue.add("order-receipt", { tenant: "", ref: "PO-1" }),
      queue.add("order-receipt", null)]);
    await queue.drain();
    for (const added of jobs) {
      const job = await queue.get(added.id);
      assert.deepEqual([job?.state, job?.attempts], ["failed", 1]);
      assert.match(job?.failedReason ?? "", /carries no tenant/);
    }
    assert.deepEqual(receipts(rows), []);
  });

test("a receipt job reads its own tenant's data: another tenant's order is gone", limit,
  async (t) => {
    const { base, rows, queue } = await startJobs(t);
    assert.equal((await post(base, "/orders", order("PO-1"), acme)).status, 201);
    await queue.drain();
    const added = await queue.add("order-receipt", { tenant: "t-globex", ref: "PO-1" });
    await queue.drain();
    const job = await queue.get(added.id);
    assert.deepEqual([job?.state, job?.attempts, job?.failedReason],
      ["failed", 1, "order is gone"]);
    assert.deepEqual(receipts(rows), [["t-acme", "PO-1", 1]]); // the first one only
  });

test("a listener that cannot add its job does not fail the request", limit,
  async (t) => {
    const { base, rows, queue } = await startJobs(t);
    await queue.close(); // the queue refuses add(): the listener's promise rejects
    const res = await post(base, "/orders", order("PO-2"), acme);
    assert.equal(res.status, 201);
    assert.deepEqual(receipts(rows), []);
    const read = await fetch(`${base}/orders/PO-2`, { headers: acme });
    assert.equal(read.status, 200); // the order is stored; only the receipt is lost
  });
