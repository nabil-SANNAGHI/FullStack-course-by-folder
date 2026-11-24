// file: acme-orders/web/src/api/client.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { ApiError, createApiClient } from "./client.ts";
import { createFakeServer } from "./fake-server.ts";

test("reads products and places an order through the fake server", async () => {
  const api = createApiClient(createFakeServer().fetch);
  const products = await api.getProducts("acme-jp");
  assert.deepEqual(products.map((product) => product.name), ["Tea bowl"]);
  const order = await api.placeOrder("acme-jp", {
    customer: "Hikari Bakery",
    email: "orders@hikari.example",
    note: "",
    lines: [{ productId: "p-500", quantity: 1 }],
  });
  assert.equal(order.id, "J-2003");
  assert.deepEqual(order.total, { amountMinor: 2382, currency: "JPY" }); // 2200 + 182
});

test("a non-2xx answer becomes an ApiError with the server's message", async () => {
  const server = createFakeServer();
  server.failNext(1);
  const api = createApiClient(server.fetch);
  await assert.rejects(api.getOrders("acme-demo"), (error) => {
    assert.ok(error instanceof ApiError);
    assert.equal(error.status, 503);
    assert.equal(error.message, "service unavailable (simulated)");
    return true;
  });
});

test("a response of the wrong shape is rejected before anyone can cache it", async () => {
  // A server that answers 200 with a product whose price is a float of dollars.
  const api = createApiClient(async () =>
    Response.json([{ id: "p-1", name: "Mug", description: "", price: 14.99 }]),
  );
  await assert.rejects(api.getProducts("acme-demo"), {
    name: "TypeError",
    message: "unexpected response shape from /api/tenants/acme-demo/products",
  });
});

test("searches with an encoded text and reads one order", async () => {
  const server = createFakeServer();
  const api = createApiClient(server.fetch);
  const found = await api.searchOrders("acme-demo", "alder & co");
  assert.deepEqual(found, []); // "&" stayed part of the text
  const order = await api.getOrder("acme-jp", "J-2002");
  assert.equal(order.customer, "Aozora Hotel");
  await assert.rejects(api.getOrder("acme-jp", "A-1001"), { status: 404 });
  assert.deepEqual(server.requests, [
    "GET /api/tenants/acme-demo/orders?q=alder+%26+co",
    "GET /api/tenants/acme-jp/orders/J-2002",
    "GET /api/tenants/acme-jp/orders/A-1001",
  ]);
});
