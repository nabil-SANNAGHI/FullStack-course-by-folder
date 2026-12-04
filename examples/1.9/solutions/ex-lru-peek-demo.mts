// file: examples/1.9/solutions/ex-lru-peek-demo.mts
// The starter's sequence, with peek() for the look, then a resize.
import { LruCache } from "./ex-lru-peek.mts";

const cache = new LruCache(3);
cache.set("acme", 100);
cache.set("bolt", 200);
cache.set("core", 300);
cache.peek("acme"); // only a look: acme stays the oldest key
cache.set("dyne", 400); // evicts acme, the least recently used key
console.log("keys:", cache.keys());
console.log("stats:", cache.stats());
cache.resize(2);
console.log("after resize(2):", cache.keys(), cache.stats());
