// file: examples/5.5/exercises/ex-refpipe/check-refpipe.mts
// Usage: see run-all.sh. SOLUTION=1 checks solutions/ex-refpipe.
import { finish, load, send, test, using } from "../harness.mts";

type Exercise = typeof import("./ref-pipe.mts");
const { Orders, RefPipe } = await load<Exercise>(import.meta.dirname, "ref-pipe.mjs");

const one = (ref: string) => using([Orders], async (base) => {
  const res = await send(`${base}/orders/${ref}`);
  return `${res.status} ${res.text}`;
});
const bad = (code = "INVALID_REF") =>
  new RegExp(`^400 \\{"error":\\{"code":"${code}","message":"[^"]+"\\}\\}$`);

await test("a good ref passes through", async () =>
  (await one("PO-12")) === '200 {"ref":"PO-12"}');
await test("the pipe trims and upper-cases (%20po-7 becomes PO-7)", async () =>
  (await one("%20po-7")) === '200 {"ref":"PO-7"}');
await test("six digits pass, seven answer 400 INVALID_REF", async () =>
  (await one("PO-123456")) === '200 {"ref":"PO-123456"}'
    && bad().test(await one("PO-1234567")));
await test("a wrong shape answers 400 INVALID_REF", async () => {
  for (const ref of ["x", "PO-", "PO-1x", "XPO-1", "PO-1%20x"]) {
    if (!bad().test(await one(ref))) return false;
  }
  return true;
});
const status = (value: unknown): number | undefined => {
  try {
    new RefPipe().transform(value, { type: "param" });
    return undefined;
  } catch (error) {
    return (error as { getStatus(): number }).getStatus();
  }
};
await test("a value that is not a string throws a BadRequestException", () =>
  status(5) === 400 && status(["PO-1"]) === 400);
finish(
  "the pipe normalises a ref and refuses the rest with INVALID_REF",
  "ex-refpipe: a PipeTransform with a coded 400",
);
