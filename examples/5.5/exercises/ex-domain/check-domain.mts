// file: examples/5.5/exercises/ex-domain/check-domain.mts
// Usage: see run-all.sh. SOLUTION=1 checks solutions/ex-domain.
import { finish, load, send, test, using } from "../harness.mts";

type Exercise = typeof import("./domain.mts");
const { Stock } = await load<Exercise>(import.meta.dirname, "domain.mjs");

const call = (path: string, method = "GET") => using([Stock], async (base) => {
  const res = await send(`${base}/stock/${path}`, method);
  return { status: res.status, text: res.text };
});

await test("OutOfStock answers 409 with the code only", async () => {
  const res = await call("reserve", "POST");
  return res.status === 409 && res.text === '{"error":{"code":"OUT_OF_STOCK"}}';
});
await test("the answer leaks neither the sku nor the message", async () => {
  const res = await call("reserve", "POST");
  return !res.text.includes("S-1") && !res.text.includes("no stock");
});
await test("an HttpException keeps its own answer (404)", async () =>
  (await call("missing")).status === 404);
await test("an unknown error is still a 500 and leaks nothing", async () => {
  const res = await call("boom");
  return res.status === 500 && !res.text.includes("hunter2")
    && !res.text.includes("OUT_OF_STOCK");
});
finish(
  "the filter maps one domain error to 409 and leaves the rest alone",
  "ex-domain: @Catch(OutOfStock) answering 409 without the message",
);
