// file: acme-orders/server/test/logger.test.mts
import assert from "node:assert/strict";
import { setImmediate } from "node:timers/promises";
import { test } from "node:test";
import { AppError } from "acme-orders";
import { withContext } from "../src/context/request-context.mts";
import { createLogger, silentLogger, stdoutSink } from "../src/log/logger.mts";
import type { Fields, LoggerOptions } from "../src/log/logger.mts";

// A hung wait fails its test after 30 s; no test here opens a socket or a timer.
const limit = { timeout: 30_000 };
const TIME = "2026-12-22T02:10:00.000Z";
const clock = () => new Date(TIME);

function capture(options: Partial<LoggerOptions> = {}) {
  const lines: string[] = [];
  const sink = (line: string): void => void lines.push(line);
  const log = createLogger({ sink, clock, ...options });
  return { log, lines, rows: () => lines.map((line) => JSON.parse(line) as Fields) };
}

// Reads a path of keys from parsed JSON, so a missing level is undefined, not a throw.
function at(value: unknown, ...path: string[]): unknown {
  let current = value;
  for (const key of path) current = (current as Fields | undefined)?.[key];
  return current;
}

test("an event is one JSON line; time, level and msg cannot be overridden", () => {
  const { log, lines } = capture();
  log.info("order stored", { orderId: "o-17", at: new Date(0), level: "spoof" });
  assert.equal(lines.length, 1);
  assert.deepEqual(JSON.parse(lines[0] ?? ""), {
    time: TIME,
    level: "info",
    msg: "order stored",
    orderId: "o-17",
    at: "1970-01-01T00:00:00.000Z",
  });
  assert.ok(!(lines[0] ?? "").includes("\n"));
});

test("a line under the threshold is dropped before its fields are read", () => {
  const quiet = capture();
  quiet.log.debug("default level is info");
  assert.equal(quiet.lines.length, 0);
  const { log, rows } = capture({ level: "warn" });
  let reads = 0;
  const fields = {
    get total() {
      reads++;
      return 42;
    },
  };
  log.debug("d", fields);
  log.info("i", fields);
  assert.equal(reads, 0);
  log.warn("w", fields);
  log.error("e");
  assert.deepEqual(rows().map((row) => row.level), ["warn", "error"]);
  assert.equal(reads, 1);
  assert.equal(log.isLevelEnabled("info"), false);
  assert.equal(log.isLevelEnabled("warn"), true);
  const strict = capture({ level: "error" }); // warn ranks below error
  strict.log.warn("w");
  strict.log.error("e");
  assert.deepEqual(strict.rows().map((row) => row.level), ["error"]);
});

test("the request id comes from the context; a field cannot replace it", () => {
  const { log, rows } = capture();
  log.info("outside");
  withContext({ requestId: "r-1", tenantId: "t1" }, () => {
    log.info("inside");
    log.info("forged", { requestId: "caller-9" });
    log.child({ requestId: "child-9" }).info("forged by a child");
  });
  const [outside, inside, forged, byChild] = rows();
  assert.equal(at(outside, "requestId"), undefined);
  assert.equal(at(inside, "requestId"), "r-1");
  assert.equal(at(forged, "requestId"), "r-1");
  assert.equal(at(byChild, "requestId"), "r-1");
});

test("denied keys are redacted at any depth, in objects and arrays", () => {
  const { log, lines, rows } = capture({ base: { clientSecret: "hunter2" } });
  log.child({ password: "hunter2" }).info("call", {
    headers: { Authorization: "Bearer hunter2", Cookie: "sid=hunter2", accept: "*/*" },
    items: [{ sku: "A1", token: "hunter2" }, { sku: "B2", "X-API-Key": "hunter2" }],
    deep: { a: { b: { apiKey: "hunter2" } } },
  });
  assert.ok(!lines.join("").includes("hunter2"));
  const [row] = rows();
  assert.equal(at(row, "headers", "accept"), "*/*");
  assert.equal(at(row, "headers", "Authorization"), "[redacted]");
  assert.equal(at(row, "items", "0", "sku"), "A1");
  assert.equal(at(row, "items", "1", "X-API-Key"), "[redacted]");
  assert.equal(at(row, "deep", "a", "b", "apiKey"), "[redacted]");
});

test("an Error keeps name, message, code and a cause chain of three", () => {
  const { log, rows } = capture();
  const root = new Error("level 4");
  const third = new Error("level 3", { cause: root });
  const second = new Error("level 2", { cause: third });
  const top = new AppError("SAVE_FAILED", "level 1", { cause: second });
  log.error("save failed", { err: top });
  const [row] = rows();
  assert.equal(at(row, "err", "name"), "AppError");
  assert.equal(at(row, "err", "code"), "SAVE_FAILED");
  assert.equal(typeof at(row, "err", "stack"), "string");
  assert.equal(at(row, "err", "cause", "message"), "level 2");
  assert.equal(at(row, "err", "cause", "cause", "message"), "level 3");
  assert.equal("code" in (at(row, "err", "cause") as object), false);
  assert.equal(at(row, "err", "cause", "cause", "cause"), undefined);
  // a cause that is not an Error is left out; the line is still written
  log.error("odd", { err: new Error("top", { cause: "text" }) });
  const odd = rows()[1];
  assert.equal(at(odd, "err", "message"), "top");
  assert.equal(at(odd, "err", "cause"), undefined);
  assert.equal(at(odd, "logError"), undefined);
});

test("a cycle and a deep object are bounded; a shared object is not a cycle", () => {
  const { log, rows } = capture();
  const loop: Fields = { name: "loop" };
  loop.self = loop;
  const shared = { n: 1 };
  let deep: Fields = { end: true };
  for (let i = 0; i < 10; i++) deep = { inner: deep };
  log.info("shapes", { loop, twice: [shared, shared], deep });
  const [row] = rows();
  assert.equal(at(row, "loop", "self"), "[circular]");
  assert.deepEqual(at(row, "twice"), [{ n: 1 }, { n: 1 }]);
  assert.equal(typeof at(row, "deep", "inner", "inner", "inner", "inner"), "object");
  assert.equal(at(row, "deep", "inner", "inner", "inner", "inner", "inner"), "[depth]");
});

test("a bigint becomes a fallback line instead of a throw", () => {
  const { log, rows } = capture();
  assert.doesNotThrow(() => log.info("size", { n: 1n }));
  assert.deepEqual(rows(), [
    { time: TIME, level: "error", msg: "size", logError: "unserializable" },
  ]);
});

test("a child adds its fields and keeps the parent's", () => {
  const { log, rows } = capture({ base: { service: "orders" } });
  log.child({ component: "store" }).child({ shard: 2 }).info("opened", { n: 1 });
  log.info("parent");
  log.child({ n: 1 }).child({ n: 2 }).info("override");
  const [child, parent, override] = rows();
  assert.equal(at(override, "n"), 2); // the child's field beats its parent's
  assert.deepEqual(
    [at(child, "service"), at(child, "component"), at(child, "shard"), at(child, "n")],
    ["orders", "store", 2, 1],
  );
  assert.equal(at(parent, "component"), undefined);
});

test("a throwing toJSON, sink or rejection never escapes", limit, async () => {
  const { log, rows } = capture();
  const bad = {
    toJSON() {
      throw new Error("no");
    },
  };
  assert.doesNotThrow(() => log.warn("a", { bad }));
  assert.equal(at(rows()[0], "logError"), "unserializable");
  const sync = createLogger({
    sink: () => {
      throw new Error("disk");
    },
    clock,
  });
  assert.doesNotThrow(() => sync.error("b"));
  const later = createLogger({ sink: () => Promise.reject(new Error("pipe")), clock });
  later.error("c");
  await later.flush();
  assert.doesNotThrow(() => silentLogger.info("quiet"));
  await silentLogger.flush();
});

test("flush resolves only after the sink has taken every line", limit, async () => {
  const text: string[] = [];
  const callbacks: (() => void)[] = [];
  const out = {
    write(chunk: string, done: () => void): boolean {
      text.push(chunk);
      callbacks.push(done);
      return true;
    },
  };
  const log = createLogger({ sink: stdoutSink(out), clock });
  log.info("one");
  log.child({ a: 1 }).info("two");
  let flushed = false;
  const waiting = log.flush().then(() => void (flushed = true));
  log.child({ b: 2 }).info("three"); // written while flush waits: flush waits for it too
  assert.equal(text.length, 3);
  assert.ok(text.every((chunk) => chunk.endsWith("}\n")));
  for (const step of [0, 1]) {
    callbacks[step]?.();
    await setImmediate();
    assert.equal(flushed, false, `after callback ${step}`);
  }
  callbacks[2]?.();
  await waiting;
  assert.equal(flushed, true);
  await log.flush(); // nothing pending: resolves at once
});
