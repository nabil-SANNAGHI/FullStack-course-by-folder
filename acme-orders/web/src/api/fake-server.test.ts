// file: acme-orders/web/src/api/fake-server.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { createFakeServer } from "./fake-server.ts";

const post = (body: unknown) => ({ method: "POST", body: JSON.stringify(body) });
// The checkout fields every order now carries (Section 2.8.7).
const buyer = { customer: " Kiln Studio ", email: "kiln@example.com", note: "" };

test("each tenant gets its own products and orders", async () => {
  const server = createFakeServer();
  const demo = await (await server.fetch("/api/tenants/acme-demo/products")).json();
  const jp = await (await server.fetch("/api/tenants/acme-jp/orders")).json();
  assert.deepEqual(demo.map((product: { id: string }) => product.id), ["p-100", "p-200"]);
  assert.deepEqual(jp.map((order: { id: string }) => order.id), ["J-2001", "J-2002"]);
  const missing = await server.fetch("/api/tenants/nobody/orders");
  assert.equal(missing.status, 404);
});

test("the server prices the order itself and ignores a total in the body", async () => {
  const server = createFakeServer({ today: () => "2026-11-23" });
  const lines = [{ productId: "p-100", quantity: 2 }];
  const response = await server.fetch(
    "/api/tenants/acme-demo/orders",
    post({ ...buyer, lines, total: { amountMinor: 1, currency: "USD" } }),
  );
  assert.equal(response.status, 201);
  assert.deepEqual(await response.json(), {
    id: "A-1004",
    customer: "Kiln Studio",
    placedAt: "2026-11-23",
    status: "pending",
    total: { amountMinor: 3245, currency: "USD" }, // 2 x 1499 + 247 tax at 8.25%
  });
  const list = await (await server.fetch("/api/tenants/acme-demo/orders")).json();
  assert.equal(list.length, 4);
});

test("bad orders get a 400 with a message", async () => {
  const server = createFakeServer();
  const unknown = await server.fetch(
    "/api/tenants/acme-jp/orders",
    post({ lines: [{ productId: "p-100", quantity: 1 }] }), // an acme-demo product
  );
  assert.equal(unknown.status, 400);
  assert.deepEqual(await unknown.json(), { error: 'unknown product "p-100"' });
  const zero = await server.fetch(
    "/api/tenants/acme-jp/orders",
    post({ lines: [{ productId: "p-500", quantity: 0 }] }),
  );
  assert.equal(zero.status, 400);
});

test("failNext and failureRate give 503s; a failed order writes nothing", async () => {
  const server = createFakeServer();
  server.failNext(1);
  const failed = await server.fetch(
    "/api/tenants/acme-demo/orders",
    post({ lines: [{ productId: "p-100", quantity: 1 }] }),
  );
  assert.equal(failed.status, 503);
  const list = await (await server.fetch("/api/tenants/acme-demo/orders")).json();
  assert.equal(list.length, 3);

  const always = createFakeServer({ failureRate: 0.5, random: () => 0.2 });
  const never = createFakeServer({ failureRate: 0.5, random: () => 0.7 });
  assert.equal((await always.fetch("/api/tenants/acme-jp/products")).status, 503);
  assert.equal((await never.fetch("/api/tenants/acme-jp/products")).status, 200);
});

test("an aborted request rejects with the signal's reason", async () => {
  const server = createFakeServer({ latencyMs: 50 });
  const controller = new AbortController();
  const pending = server.fetch("/api/tenants/acme-demo/orders", {
    signal: controller.signal,
  });
  controller.abort();
  await assert.rejects(pending, { name: "AbortError" });
  assert.deepEqual(server.requests, ["GET /api/tenants/acme-demo/orders"]);
});

test("orders can be searched and read one by one", async () => {
  const server = createFakeServer();
  const ids = async (path: string) =>
    (await (await server.fetch(path)).json()).map((order: { id: string }) => order.id);
  const base = "/api/tenants/acme-demo/orders";
  assert.deepEqual(await ids(`${base}?q=BAY`), ["A-1001"]); // customer, any case
  assert.deepEqual(await ids(`${base}?q=a-100`), ["A-1001", "A-1002", "A-1003"]);
  assert.deepEqual(await ids(`${base}?q=`), ["A-1001", "A-1002", "A-1003"]);
  const one = await server.fetch(`${base}/A-1002`);
  assert.equal((await one.json()).customer, "Alder Books");
  assert.equal((await server.fetch(`${base}/A-9999`)).status, 404);
  // Another tenant's order is not found under this tenant.
  assert.equal((await server.fetch("/api/tenants/acme-jp/orders/A-1002")).status, 404);
  assert.deepEqual(server.requests.slice(0, 1), [`GET ${base}?q=BAY`]);
});

test("the server checks the checkout fields even when the form is skipped", async () => {
  const server = createFakeServer();
  const lines = [{ productId: "p-100", quantity: 1 }];
  const response = await server.fetch(
    "/api/tenants/acme-demo/orders",
    post({ ...buyer, email: "kiln@", lines }), // as a script would send it
  );
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { error: "Enter a valid e-mail address." });
  const list = await (await server.fetch("/api/tenants/acme-demo/orders")).json();
  assert.equal(list.length, 3); // nothing written
});
