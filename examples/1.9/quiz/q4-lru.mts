// file: examples/1.9/quiz/q4-lru.mts
import { LruCache } from "../lru.mts";

const prices = new LruCache(2);
prices.set("MUG", 1_200);
prices.set("PEN", 300);
prices.get("MUG");
prices.set("CAP", 900);
prices.get("PEN");
prices.get("MUG");
prices.set("PEN", 350);
console.log(prices.keys(), prices.has("CAP"));
console.log(prices.stats());
