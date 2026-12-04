// file: examples/1.9/lru-what-ifs.mts
import { LruCache } from "./lru.mts";

// What if requests cycle over one key more than the capacity?
const cycling = new LruCache(3);
for (let round = 0; round < 4; round += 1) {
  for (const key of ["a", "b", "c", "d"]) {
    if (cycling.get(key) === undefined) cycling.set(key, 1);
  }
}
console.log("cycle of 4 keys, capacity 3:", cycling.stats());

// What if the capacity is 0?
try {
  new LruCache(0);
} catch (error) {
  console.log(String(error));
}

// What if a caller checks with has() instead of get()?
const recency = new LruCache(2);
recency.set("a", 1);
recency.set("b", 2);
recency.has("a"); // does not make "a" newer
recency.set("c", 3); // evicts the least recently used key
console.log("after has(a):", recency.keys());
recency.get("b"); // makes "b" the newest
recency.set("d", 4);
console.log("after get(b):", recency.keys());
