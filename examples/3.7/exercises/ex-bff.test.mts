// file: examples/3.7/exercises/ex-bff.test.mts
// T=examples/3.7/exercises
// Your file:  node --import tsx --test $T/ex-bff.test.mts
// Solution:   SOLUTION=1 node --import tsx --test $T/ex-bff.test.mts
import assert from "node:assert/strict";
import { mock, test } from "node:test";
import type { Upstream } from "./ex-bff.mts";

const target = process.env["SOLUTION"] === "1" ? "../solutions" : ".";
const { UpstreamError, overview } = (await import(
  `${target}/ex-bff.mts`
)) as typeof import("./ex-bff.mts");

const KEY = "sk-live-4f9a-secret";

// The fields a browser must never see: what the shop pays and who supplies it.
const own = (supplier: string, costCents: number) => ({ supplier, costCents });

// A fake upstream: the raw rows echo the key, as a careless service might.
function fakeUpstream(options: { stockFails?: boolean } = {}) {
  const calls: string[] = [];
  const upstream: Upstream = {
    products(key) {
      calls.push("products");
      const debug = { authorization: `Bearer ${key}` };
      return Promise.resolve([
        { sku: "tea-01", name: "Green tea", priceCents: 450, ...own("Leaf", 210), debug },
        { sku: "cup-02", name: "Cup", priceCents: 1200, ...own("Clay", 500), debug },
      ]);
    },
    stock(key) {
      calls.push("stock");
      if (options.stockFails) {
        return Promise.reject(new Error(`401 from stock-api for Bearer ${key}`));
      }
      return Promise.resolve([{ sku: "tea-01", qty: 7, warehouse: "W-12" }]);
    },
  };
  return { upstream, calls };
}

test("the result holds three trimmed fields per product", async () => {
  const result = await overview(fakeUpstream().upstream, KEY);
  assert.deepEqual(result, {
    products: [
      { name: "Green tea", price: "4.50", inStock: true },
      { name: "Cup", price: "12.00", inStock: false },
    ],
  });
});

test("the serialised result never contains the key or an internal field", async () => {
  const text = JSON.stringify(await overview(fakeUpstream().upstream, KEY));
  for (const secret of [KEY, "Bearer", "costCents", "supplier", "warehouse", "debug"]) {
    assert.equal(text.includes(secret), false, `found ${secret}`);
  }
});

test("both upstream calls start before either one is awaited", async () => {
  const { upstream, calls } = fakeUpstream();
  const pending = overview(upstream, KEY);
  assert.deepEqual(calls, ["products", "stock"]);
  await pending;
});

test("an upstream failure becomes an UpstreamError without the key", async () => {
  mock.method(console, "error", () => {});
  const { upstream } = fakeUpstream({ stockFails: true });
  await assert.rejects(overview(upstream, KEY), (error: unknown) => {
    assert.ok(error instanceof UpstreamError);
    assert.equal(error.message.includes(KEY), false);
    return true;
  });
});
