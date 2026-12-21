// file: examples/4.6/exercises/ex-logger/check-logger.mjs
// Usage (repository root): node examples/4.6/exercises/ex-logger/check-logger.mjs
// Solution: SOLUTION=1, same command (checks examples/4.6/solutions/ex-logger).
// 100 concurrent requests put an order through the lab's withEvents; a listener logs.
import { setImmediate as tick } from "node:timers/promises";
import { pathToFileURL } from "node:url";
import { withContext } from
  "../../../../acme-orders/server/src/context/request-context.mts";
import { ServerEvents, withEvents } from
  "../../../../acme-orders/server/src/events/server-events.mts";

const here = import.meta.dirname;
const dir = process.env["SOLUTION"] === "1" ? `${here}/../../solutions/ex-logger` : here;
const { makeLogger } = await import(pathToFileURL(`${dir}/logger.mts`).href);
setTimeout(() => {
  console.log("FAIL: timed out after 30 s");
  process.exit(1);
}, 30_000).unref();

let ok = true;
const test = (name, pass) => {
  console.log(`${pass ? "ok  " : "FAIL"} ${name}`);
  ok &&= pass;
};

const lines = [];
const log = makeLogger((line) => lines.push(line));
const events = new ServerEvents();
events.subscribe("order.stored", (stored) =>
  log("order stored", {
    ref: stored.ref,
    auth: { token: `secret-${stored.ref}` },
    items: [{ sku: "MUG", token: `secret-item-${stored.ref}` }],
  }));
// A stand-in store: the put finishes after a wait, as the file store's does.
const store = withEvents({ put: async () => { await tick(); await tick(); } }, events);

await Promise.all(Array.from({ length: 100 }, (_, i) =>
  withContext({ requestId: `req-${i}`, tenantId: `tenant-${i % 4}` }, async () => {
    await tick();
    await store.put({ ref: `ref-${i}` });
  })));

const parsed = lines.map((line) => JSON.parse(line));
console.log(`${parsed.length} lines; first:`);
console.log(JSON.stringify(parsed[0], null, 2));
test("100 lines", parsed.length === 100);
test("every line carries the id of its own request",
  parsed.every((l) => l.requestId === `req-${l.ref.slice(4)}`));
test("and its tenant",
  parsed.every((l) => l.tenantId === `tenant-${Number(l.ref.slice(4)) % 4}`));
test("the token is redacted at depth, by field name",
  parsed.every((l) => l.auth?.token === "[redacted]"));
test("a token inside an array is redacted too",
  parsed.every((l) => l.items?.[0]?.token === "[redacted]"));
test("no secret anywhere in the output", !lines.join("\n").includes("secret-"));
test("the other fields are kept", parsed.every((l) => l.message === "order stored"));

// Outside a request: no ids, no throw, and the caller's object is not changed.
const outside = [];
const logOut = makeLogger((line) => outside.push(line));
const fields = { token: "t-1", n: 1 };
logOut("startup", fields);
const line = JSON.parse(outside[0] ?? "{}");
test("outside a request the line has no requestId", !("requestId" in line));
test("the caller's fields object was not modified", fields.token === "t-1");
test("a top-level token is redacted too", line.token === "[redacted]");

if (ok) console.log("PASS: every line names its request; secrets stay out");
else {
  console.log("FAIL: read getContext() inside the logger; redact a copy");
  process.exitCode = 1;
}
