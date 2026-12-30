// file: examples/5.2/exercises/ex-params/check-params.mjs
// Usage (repository root): node examples/5.2/exercises/ex-params/check-params.mjs
// Solution: SOLUTION=1, same command (checks examples/5.2/solutions/ex-params).
// One server on port 0, loopback only, closed before the end. This is the test the
// exercise asks for: the 400 INVALID_PARAMS, and what it must not do.
import express from "express";
import { finish, load, test } from "../harness.mjs";
import { errorHandler, silentLogger } from "../lab.mts";

const { refParams, refRouter } = await load(import.meta.dirname, "params.mts");
const order = (ref) => ({ ref, tenantId: "t1", currency: "EUR", lines: [] });
const long64 = "r".repeat(64);
const known = new Map([["A-1", order("A-1")], [long64, order(long64)]]);
let finds = 0;
const app = express();
app.use(refRouter((ref) => {
  finds++;
  return known.get(ref);
}));
app.use(errorHandler(silentLogger));
const server = app.listen(0, "127.0.0.1");
await new Promise((resolve) => server.once("listening", resolve));
const get = async (path) => {
  const res = await fetch(`http://127.0.0.1:${server.address().port}${path}`,
    { signal: AbortSignal.timeout(5000) });
  return { status: res.status, body: await res.json() };
};
try {
  test("the schema takes 1 to 64 characters",
    refParams.safeParse({ ref: "A" }).success &&
    refParams.safeParse({ ref: long64 }).success &&
    !refParams.safeParse({ ref: "" }).success &&
    !refParams.safeParse({ ref: `${long64}x` }).success);
  const found = await get("/orders/A-1");
  test("a known ref is 200 and the order", found.status === 200 &&
    found.body.ref === "A-1" && finds === 1);
  const edge = await get(`/orders/${long64}`);
  test("a ref of 64 characters still goes through", edge.status === 200 && finds === 2);
  const long = await get(`/orders/${long64}x`);
  test("a ref of 65 characters is 400 INVALID_PARAMS",
    long.status === 400 && long.body.error.code === "INVALID_PARAMS" &&
    typeof long.body.error.message === "string" && long.body.error.message !== "");
  test("the handler never saw the long ref", finds === 2);
  const missing = await get("/orders/Z-9");
  test("an unknown short ref is still 404 from the handler",
    missing.status === 404 && missing.body.error === "NOT_FOUND" && finds === 3);
} finally {
  server.closeAllConnections();
  server.close();
}
finish("a ref over 64 characters is 400 INVALID_PARAMS before the handler",
  "ex-params: refParams (1 to 64 characters) in validate({ params })");
