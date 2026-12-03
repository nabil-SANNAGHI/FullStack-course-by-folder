// file: examples/1.7/solutions/ex-abortable-quote.test.mts
import assert from "node:assert/strict";
import { getEventListeners } from "node:events";
import { test } from "node:test";
import { fetchQuote, quoteWithin } from "./ex-abortable-quote.mts";

test("on time: the price, and no listener left on the signal", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const caller = new AbortController();
  const quote = fetchQuote("MUG-1", caller.signal);
  t.mock.timers.tick(50);
  assert.equal(await quote, 1250);
  assert.equal(getEventListeners(caller.signal, "abort").length, 0); // Section 1.7.9
});

test("timed out: rejects, and the supplier's timer is cleared", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  // A spy (a wrapper that counts calls; test doubles: Chapter 10.2).
  const clear = t.mock.method(globalThis, "clearTimeout");
  const quote = quoteWithin("MUG-1", 20);
  t.mock.timers.tick(20);
  await assert.rejects(quote, { message: "quote for MUG-1 timed out after 20 ms" });
  assert.equal(clear.mock.callCount(), 2); // fetchQuote's timer, then quoteWithin's
});

test("caller aborted: rejects with the caller's reason", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const caller = new AbortController();
  const quote = quoteWithin("MUG-1", 100, caller.signal);
  t.mock.timers.tick(10);
  caller.abort(new Error("user left the page"));
  await assert.rejects(quote, { message: "user left the page" });
});
