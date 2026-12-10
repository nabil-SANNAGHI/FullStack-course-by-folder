// file: acme-orders/src/lib/lru-cache.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { LruCache } from "./lru-cache.mts";
import type { PriceList } from "./lru-cache.mts";

type Equal<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;

const list = (unitMinor: number): PriceList => new Map([["PEN", unitMinor]]);

test("a hit refreshes recency, so the least recently used key is evicted", () => {
  const cache = new LruCache<string, PriceList>(2);
  cache.set("acme", list(100));
  cache.set("globex", list(200));
  cache.get("acme"); // acme is now the newest
  cache.set("core", list(300)); // over capacity: globex goes
  assert.deepEqual(cache.keys(), ["acme", "core"]);
  assert.deepEqual(cache.stats(), { hits: 1, misses: 0, evictions: 1 });
});

test("setting an existing key refreshes it without evicting", () => {
  const cache = new LruCache<string, PriceList>(2);
  cache.set("acme", list(100));
  cache.set("globex", list(200));
  cache.set("acme", list(150));
  assert.deepEqual(cache.keys(), ["globex", "acme"]);
  assert.equal(cache.get("acme")?.get("PEN"), 150);
  assert.equal(cache.stats().evictions, 0);
});

test("getOrLoad loads once while the key stays cached, and counts the miss", () => {
  const cache = new LruCache<string, PriceList>(2);
  const loaded: string[] = [];
  const load = (tenant: string): PriceList => {
    loaded.push(tenant);
    return list(100);
  };
  const first = cache.getOrLoad("acme", load);
  const second = cache.getOrLoad("acme", load);
  assert.equal(first, second); // the same Map object
  assert.deepEqual(loaded, ["acme"]);
  assert.deepEqual(cache.stats(), { hits: 1, misses: 1, evictions: 0 });
});

test("delete removes a key, so the next getOrLoad loads it again", () => {
  const cache = new LruCache<string, PriceList>(2);
  cache.set("acme", list(100));
  assert.equal(cache.delete("acme"), true);
  assert.equal(cache.delete("acme"), false);
  assert.equal(cache.getOrLoad("acme", () => list(120)).get("PEN"), 120);
});

test("the capacity must be a positive whole number", () => {
  for (const capacity of [0, 1.5, -1]) {
    assert.throws(() => new LruCache(capacity), RangeError);
  }
});

// Section 1.11.9: K and V are parameters, so a cache of numbers needs no PriceList.
test("a cache of numbers by number: the types follow the arguments", () => {
  const cache = new LruCache<number, string>(2);
  cache.set(1, "one");
  cache.set(2, "two");
  cache.set(3, "three"); // over capacity: key 1 goes
  assert.deepEqual(cache.keys(), [2, 3]);
  const found = cache.get(3);
  const exact: Equal<typeof found, string | undefined> = true; // type test
  assert.equal(exact, true);
  assert.equal(found, "three");
});
