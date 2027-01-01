// file: examples/5.2/exercises/ex-v2/check-v2.mjs
// Usage (repository root): node examples/5.2/exercises/ex-v2/check-v2.mjs
// Solution: SOLUTION=1, same command (checks examples/5.2/solutions/ex-v2).
// One server on port 0, loopback only, closed before the end. The tests on both
// versions: shape, paging, one service, the bad-limit answer, a version that is not
// mounted.
import { finish, load, test } from "../harness.mjs";
import { createFakeRepository, createOrderService, silentLogger } from "../lab.mts";

const { buildVersions } = await load(import.meta.dirname, "versions.mts");
const order = (ref) => ({ ref, tenantId: "t1", currency: "EUR", lines: [] });
const service = createOrderService(
  createFakeRepository([order("A-1"), order("A-2"), order("A-3")]));
let lists = 0;
const counted = { ...service, list: (query) => {
  lists++;
  return service.list(query);
} };
const server = buildVersions(counted, silentLogger).listen(0, "127.0.0.1");
await new Promise((resolve) => server.once("listening", resolve));
const get = async (path) => {
  const res = await fetch(`http://127.0.0.1:${server.address().port}${path}`,
    { signal: AbortSignal.timeout(5000) });
  return { status: res.status, body: await res.json() };
};
const refs = (items) => Array.isArray(items) ? items.map((o) => o.ref).join() : "-";
try {
  const v1 = await get("/v1/orders?limit=2");
  test("v1 keeps its shape: items and next",
    v1.status === 200 && refs(v1.body.items) === "A-1,A-2" &&
    typeof v1.body.next === "string" && !("data" in v1.body));
  const v2 = await get("/v2/orders?limit=2");
  test("v2: data and the same cursor, no items key",
    v2.status === 200 && refs(v2.body.data) === "A-1,A-2" &&
    v2.body.next === v1.body.next && !("items" in v2.body));
  test("both versions called the one service", lists === 2);
  const last = await get(`/v2/orders?limit=2&cursor=${v2.body.next}`);
  test("v2 second page: the last order and next null",
    last.status === 200 && refs(last.body.data) === "A-3" && last.body.next === null);
  const all = await get("/v2/orders");
  test("v2 default limit: all three, next null",
    refs(all.body.data) === "A-1,A-2,A-3" && all.body.next === null);
  const bad = await get("/v2/orders?limit=0");
  test("v2 limit=0 is 400 INVALID_QUERY",
    bad.status === 400 && bad.body.error?.code === "INVALID_QUERY");
  const forged = await get("/v2/orders?cursor=forged");
  test("v2 forged cursor is 400 INVALID_QUERY",
    forged.status === 400 && forged.body.error?.code === "INVALID_QUERY");
  const paths = await Promise.all(
    ["/v1/ORDERS", "/v1/orders/", "/v2/ORDERS", "/v2/orders/"].map(get));
  test("v2 paths match like v1: upper case and a trailing slash are 404",
    paths.every((r) => r.status === 404));
  const one = await get("/v1/orders/A-2");
  test("v1 still serves one order", one.status === 200 && one.body.ref === "A-2");
  const v3 = await get("/v3/orders");
  test("v3 is the JSON 404", v3.status === 404 && v3.body.error?.code === "NOT_FOUND");
} finally {
  server.closeAllConnections();
  server.close();
}
finish("v1 and v2 share one service; v2 answers { data, next }",
  "ex-v2: a /v2 router with { data, next } mounted beside /v1 over one service");
