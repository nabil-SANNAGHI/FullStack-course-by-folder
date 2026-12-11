import assert from "node:assert/strict";
import { test } from "node:test";
import { NextRequest } from "next/server";
import { health } from "../src/api/health";
import { listBody, productReply } from "../src/api/products";
import { listProducts } from "../src/products/listProducts";
import { shared } from "../src/shop/store";

test("the list body names exactly three fields per product", () => {
  const body = listBody(listProducts());
  assert.equal(body.products.length, 3);
  assert.deepEqual(Object.keys(body.products[0] ?? {}), ["sku", "name", "priceCents"]);
});

test("an unknown SKU is a 404 with an error body, a known one carries the tenant", () => {
  const missing = productReply(listProducts(), "nope-99", "acme");
  assert.equal(missing.status, 404);
  assert.deepEqual(missing.body, {
    error: { code: "not_found", message: "No product with SKU nope-99." },
  });
  const found = productReply(listProducts(), "tea-01", "acme");
  assert.equal(found.status, 200);
  assert.deepEqual(found.body, {
    product: { sku: "tea-01", name: "Green tea", priceCents: 450 },
    tenant: "acme",
  });
});

test("health rounds the uptime down and prints the instant in UTC", () => {
  const report = health(12.9, new Date("2026-12-11T10:00:00Z"));
  assert.deepEqual(report, {
    status: "ok",
    uptimeSeconds: 12,
    at: "2026-12-11T10:00:00.000Z",
  });
});

test("shared makes the value once and hands the same object to every caller", () => {
  let made = 0;
  const first = shared("api-test", () => (made += 1, new Map<string, number>()));
  const second = shared("api-test", () => (made += 1, new Map<string, number>()));
  assert.equal(first, second);
  assert.equal(made, 1);
});

test("the list and the product routes see one product list", async () => {
  const { addProduct } = await import("../src/products/listProducts");
  assert.equal(addProduct({ sku: "mug-03", name: "Enamel mug", priceCents: 890 }), true);
  assert.equal(listBody(listProducts()).products.length, 4);
  assert.equal(productReply(listProducts(), "mug-03", "acme").status, 200);
});

test("the product handler reads the cookie, then needs the cache", async () => {
  const request = new NextRequest("http://t/api/products/tea-01", {
    headers: { cookie: "tenant=acme" },
  });
  assert.equal(request.cookies.get("tenant")?.value, "acme");
  const { GET } = await import("../app/api/products/[sku]/route");
  const context = { params: Promise.resolve({ sku: "tea-01" }) };
  await assert.rejects(GET(request, context), /cacheTag\(\). is only available/);
});

test("the health handler cannot run outside a request", async () => {
  const { GET } = await import("../app/api/health/route");
  await assert.rejects(GET(), /`connection` was called outside a request scope/);
});
