// file: examples/5.6/exercises/ex-collide/collide.mts
// Exercise: the colliding-tenant test for a new wrapper (Section 5.6.10).
import { as } from "./cache.mts";
import type { Cache } from "./cache.mts";

// 1. Write `isolated(cache)`: it returns true when the wrapper keeps tenants apart. Use
//    a fresh cache per call (the check passes one), two tenants and the SAME key, and
//    a pair of ids where one is the start of the other ("u-a" and "u-ab"), and the
//    listing. It must return true for the correct wrapper and false for each of the
//    four faulty variants of cache.mts.
export function isolated(cache: Cache): boolean {
  void as;
  void cache;
  return true;
}
