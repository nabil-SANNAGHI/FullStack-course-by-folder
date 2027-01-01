// file: examples/5.6/solutions/ex-collide/collide.mts
// Solution of examples/5.6/exercises/ex-collide/collide.mts.
import { as } from "../../exercises/ex-collide/cache.mts";
import type { Cache } from "../../exercises/ex-collide/cache.mts";

export function isolated(cache: Cache): boolean {
  as("t-acme", () => cache.set("k", "acme"));
  as("t-globex", () => cache.set("k", "globex"));
  if (as("t-acme", () => cache.get("k")) !== "acme") return false;
  if (as("t-globex", () => cache.get("k")) !== "globex") return false;
  as("u-a", () => cache.set("only-a", "1"));
  as("u-ab", () => cache.set("only-ab", "2"));
  const mine = as("u-a", () => cache.keys());
  return mine.length === 1 && mine[0] === "only-a";
}
