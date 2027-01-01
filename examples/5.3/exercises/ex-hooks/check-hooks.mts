// file: examples/5.3/exercises/ex-hooks/check-hooks.mts
// Usage: see run-all.sh. SOLUTION=1 checks solutions/ex-hooks.
import { finish, load, test } from "../harness.mts";

type Exercise = typeof import("./hooks.mts");
const { observe } = await load<Exercise>(import.meta.dirname, "hooks.mjs");

const same = (got: unknown, want: unknown): boolean =>
  JSON.stringify(got) === JSON.stringify(want);
const inits = ["Bad.onModuleInit", "Good.onModuleInit"];
const closes = ["Bad.onModuleDestroy", "Good.onModuleDestroy"];

await test("a failing onModuleInit: init rejects, both init hooks ran", async () => {
  const seen = await observe(true);
  return seen.rejected && same(seen.init, inits);
});
await test("after the failure close() still runs both destroy hooks", async () =>
  same((await observe(true)).close, closes));
await test("no failure: init resolves, the same hooks run", async () =>
  same(await observe(false), { rejected: false, init: inits, close: closes }));
finish(
  "init rejected, both init hooks ran, close ran both destroy hooks",
  "ex-hooks: observe(fail) reports the hooks of init() and close()",
);
