// file: examples/5.5/exercises/ex-order/check-order.mts
// Usage: see run-all.sh. SOLUTION=1 checks solutions/ex-order.
import { finish, load, send, test, using } from "../harness.mts";

type Exercise = typeof import("./order.mts");
const x = await load<Exercise>(import.meta.dirname, "order.mjs");

// Runs one request against the real app and returns what the elements noted.
const recorded = (path: string, headers: Record<string, string> = {}) =>
  using([x.Ordered], async (base) => {
    x.calls.length = 0;
    await send(`${base}${path}`, "GET", undefined, headers);
    return x.calls.join(" ");
  }, x.bindings);

await test("a request that passes: the order of all six", async () =>
  (await recorded("/order?n=1")) === x.predictedOk.join(" "));
await test("a refusal by the controller guard: no interceptor, pipe or handler",
  async () => (await recorded("/order?n=1", { "x-deny": "1" }))
    === x.predictedRefused.join(" "));
await test("a pipe error: the interceptors see it, then the filter", async () =>
  (await recorded("/order?n=bad")) === x.predictedBadPipe.join(" "));
finish(
  "three predictions equal three recordings of the real app",
  "ex-order: predict the order for a pass, a refusal and a pipe error",
);
