// file: examples/3.6/exercises/ex-redirect.test.mts
// Your file:  node --test examples/3.6/exercises/ex-redirect.test.mts
// Solution:   SOLUTION=1 node --test examples/3.6/exercises/ex-redirect.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import type { OrderStore } from "./ex-redirect.mts";

const target = process.env["SOLUTION"] === "1" ? "../solutions" : ".";
const { createPlaceAction } = (await import(
  `${target}/ex-redirect.mts`
)) as typeof import("./ex-redirect.mts");

class RedirectSignal extends Error {
  readonly url: string;
  constructor(url: string) {
    super(`redirect to ${url}`);
    this.url = url;
  }
}

const redirect = (url: string): never => {
  throw new RedirectSignal(url);
};

test("a successful order ends by throwing the redirect to the caller", async () => {
  const store: OrderStore = { orders: [], failNext: false };
  const place = createPlaceAction(store, redirect);
  await assert.rejects(place(), (error: unknown) => {
    assert.ok(error instanceof RedirectSignal, "the redirect must escape the action");
    assert.equal(error.url, "/orders/done");
    return true;
  });
  assert.deepEqual(store.orders, ["o-1"]);
});

test("a failing write returns the error state and does not redirect", async () => {
  const store: OrderStore = { orders: [], failNext: true };
  const place = createPlaceAction(store, redirect);
  const result = await place();
  assert.deepEqual(result, { status: "error", message: "Could not place the order." });
  assert.deepEqual(store.orders, []);
});
