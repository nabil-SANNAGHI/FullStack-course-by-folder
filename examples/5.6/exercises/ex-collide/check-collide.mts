// file: examples/5.6/exercises/ex-collide/check-collide.mts
// Usage: see run-all.sh. SOLUTION=1 checks solutions/ex-collide.
import { finish, load, test } from "../harness.mts";
import { wrap } from "./cache.mts";
import type { Variant } from "./cache.mts";

type Exercise = typeof import("./collide.mts");
const { isolated } = await load<Exercise>(import.meta.dirname, "collide.mjs");

const verdict = (variant: Variant): boolean => isolated(wrap(new Map(), variant));

await test("the correct wrapper is judged isolated", async () => verdict("correct"));
await test("no-prefix (one key space for everyone) is judged leaking", async () =>
  !verdict("no-prefix"));
await test("no-separator (u-a against u-ab) is judged leaking", async () =>
  !verdict("no-separator"));
await test("keys-unfiltered (the listing of every tenant) is judged leaking", async () =>
  !verdict("keys-unfiltered"));
await test("keys-unstripped (the internal prefix shows) is judged faulty", async () =>
  !verdict("keys-unstripped"));
finish(
  "one test passes the correct wrapper and kills all four faults",
  "ex-collide: write isolated(cache): two tenants, one key, u-a against u-ab",
);
