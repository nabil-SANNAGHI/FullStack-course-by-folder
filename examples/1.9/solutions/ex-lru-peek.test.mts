// file: examples/1.9/solutions/ex-lru-peek.test.mts
// Run: node --test --test-timeout=5000 <file>
import assert from "node:assert/strict";
import { test } from "node:test";
import { LruCache } from "./ex-lru-peek.mts";

function filled(): LruCache {
  const cache = new LruCache(3);
  cache.set("acme", 100);
  cache.set("bolt", 200);
  cache.set("core", 300);
  return cache;
}

test("peek reads without refreshing or counting", () => {
  const cache = filled();
  assert.equal(cache.peek("acme"), 100);
  assert.equal(cache.peek("zeta"), undefined);
  assert.deepEqual(cache.keys(), ["acme", "bolt", "core"]);
  assert.deepEqual(cache.stats(), { hits: 0, misses: 0, evictions: 0 });
  cache.set("dyne", 400);
  assert.deepEqual(cache.keys(), ["bolt", "core", "dyne"]); // acme was evicted
});

test("resize evicts the oldest entries when shrinking", () => {
  const cache = filled();
  cache.get("acme"); // acme becomes the newest key
  cache.resize(1);
  assert.deepEqual(cache.keys(), ["acme"]);
  assert.deepEqual(cache.stats(), { hits: 1, misses: 0, evictions: 2 });
  cache.resize(3);
  cache.set("bolt", 200);
  assert.deepEqual(cache.keys(), ["acme", "bolt"]);
  assert.equal(cache.capacity, 3);
});

test("resize rejects a bad capacity and keeps the old one", () => {
  const cache = filled();
  for (const bad of [0, -1, 2.5]) {
    assert.throws(() => cache.resize(bad), RangeError);
  }
  assert.equal(cache.capacity, 3);
  assert.equal(cache.size, 3);
});
