// file: acme-orders/server/test/probes.test.mts
import assert from "node:assert/strict";
import { once } from "node:events";
import http from "node:http";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { Readable } from "node:stream";
import { mock, test } from "node:test";
import type { TestContext } from "node:test";
import type { SupplierOrder } from "acme-orders";
import { createOrderServer } from "../src/http/http-server.mts";
import { DEFAULT_CHECK_MS, createHealth, withProbes } from "../src/http/probes.mts";
import type { Health } from "../src/http/probes.mts";
import type { OrderStore } from "../src/store/file-store.mts";

const limit = { timeout: 30_000 };

// A server on port 0, closed in t.after(); `base` is its URL.
async function listening(t: TestContext, server: Server): Promise<string> {
  t.after(() => {
    server.closeAllConnections();
    server.close();
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}

// A plain server whose own answer is 418, so a request that reaches it is recognised.
async function plain(t: TestContext, health: Health): Promise<string> {
  const server = http.createServer((_req, res) => void res.writeHead(418).end("plain"));
  withProbes(server, health);
  return listening(t, server);
}

const answer = async (url: string, init?: RequestInit) => {
  const res = await fetch(url, { signal: AbortSignal.timeout(10_000), ...init });
  return { status: res.status, headers: res.headers, text: await res.text() };
};

test("the three states answer /livez and /readyz", limit, async (t) => {
  const health = createHealth();
  const base = await plain(t, health);
  const seen: string[] = [];
  const probe = async (): Promise<void> => {
    const live = await answer(`${base}/livez`);
    const ready = await answer(`${base}/readyz`);
    assert.equal(live.text, '{"status":"ok"}');
    assert.equal(live.headers.get("content-type"), "application/json");
    assert.equal(ready.headers.get("cache-control"), "no-store");
    seen.push(`${health.state}: ${live.status} ${ready.status} ${ready.text}`);
  };
  await probe();
  health.markReady();
  await probe();
  health.markDraining();
  await probe();
  health.markReady(); // a draining service never comes back
  await probe();
  assert.deepEqual(seen, [
    'starting: 200 503 {"status":"not ready","reasons":["starting"]}',
    'ready: 200 200 {"status":"ready"}',
    'draining: 200 503 {"status":"not ready","reasons":["draining"]}',
    'draining: 200 503 {"status":"not ready","reasons":["draining"]}',
  ]);
});

test("a failing, throwing or hanging check is a reason", limit, async (t) => {
  const health = createHealth({ checkTimeoutMs: 20 });
  const base = await plain(t, health);
  health.markReady();
  health.check("fine", () => true);
  assert.equal((await answer(`${base}/readyz`)).status, 200);
  health.check("db", () => false);
  health.check("disk", () => {
    throw new Error("disk says: secret-path");
  });
  health.check("queue", () => new Promise<boolean>(() => {})); // never answers
  health.check("cache", async () => {
    throw new Error("rejected");
  });
  const down = await answer(`${base}/readyz`);
  assert.equal(down.status, 503);
  assert.equal(
    down.text,
    '{"status":"not ready","reasons":["db","disk","queue","cache"]}',
  ); // names only: an error message could hold a secret
  assert.equal((await answer(`${base}/livez`)).status, 200); // liveness asks nobody
  health.check("db", () => true);
  assert.deepEqual((await health.snapshot()).reasons, ["disk", "queue", "cache"]);
});

test("connection: close only while draining, on all paths", limit, async (t) => {
  const health = createHealth();
  const base = await plain(t, health);
  const closes = async (): Promise<string> => {
    const paths = ["/livez", "/readyz", "/anything"];
    const all = await Promise.all(paths.map((p) => answer(base + p)));
    return all.map((r) => r.headers.get("connection") === "close").join(" ");
  };
  assert.equal(await closes(), "false false false");
  health.markReady();
  assert.equal(await closes(), "false false false");
  health.markDraining();
  assert.equal(await closes(), "true true true");
});

test("405 with allow, HEAD, and exact path matching", limit, async (t) => {
  const health = createHealth();
  const base = await plain(t, health);
  for (const path of ["/livez", "/readyz"]) {
    for (const method of ["POST", "DELETE"]) {
      const res = await answer(base + path, { method });
      assert.equal(res.status, 405);
      assert.equal(res.headers.get("allow"), "GET, HEAD");
      assert.equal(res.text, '{"status":"method not allowed"}');
    }
  }
  const head = await answer(`${base}/readyz`, { method: "HEAD" });
  const get = await answer(`${base}/readyz`);
  assert.equal(head.status, 503);
  assert.equal(head.text, ""); // Node sends no body for HEAD, whatever the code writes
  assert.equal(head.headers.get("content-length"), String(get.text.length));
  assert.equal((await answer(`${base}/livez?probe=1`)).status, 200);
  for (const path of ["/livez/", "/livezz", "/x/readyz", "/readyz.json"]) {
    const res = await answer(base + path);
    assert.equal(res.status, 418, path); // not a probe: the original listener answers
    assert.equal(res.text, "plain");
  }
  const post = await answer(`${base}/other`, { method: "POST" });
  assert.equal(post.status, 418); // no 405 for a route the wrapper does not own
});

test("a passing check leaves no timer behind", limit, async () => {
  const timers = (): number =>
    process.getActiveResourcesInfo().filter((kind) => kind === "Timeout").length;
  const health = createHealth({ checkTimeoutMs: 600_000 });
  health.markReady();
  health.check("fine", () => true);
  const before = timers();
  assert.deepEqual(await health.snapshot(), { state: "ready", reasons: [] });
  assert.equal(timers(), before); // the 600 s budget timer was cleared
});

test("the default check budget is a bounded, pinned number", limit, async (t) => {
  // Below the pod's liveness timeoutSeconds (3), above a slow-but-healthy check.
  assert.ok(DEFAULT_CHECK_MS >= 500 && DEFAULT_CHECK_MS <= 3_000);
  t.after(() => mock.timers.reset());
  mock.timers.enable({ apis: ["setTimeout"] });
  const health = createHealth(); // no budget given: the default applies
  health.markReady();
  health.check("hangs", () => new Promise<boolean>(() => {}));
  let settled = false;
  const pending = health.snapshot().then((snap) => {
    settled = true;
    return snap;
  });
  mock.timers.tick(DEFAULT_CHECK_MS - 1);
  await Promise.resolve();
  assert.equal(settled, false); // the budget has not run out yet
  mock.timers.tick(1);
  assert.deepEqual(await pending, { state: "ready", reasons: ["hangs"] });
});

const order: SupplierOrder = {
  ref: "PO-1",
  tenantId: "t1",
  currency: "EUR",
  lines: [{ sku: "MUG", quantity: 1, unitPrice: "9.50" }],
};

const place = (base: string) =>
  answer(`${base}/orders`, { method: "POST", body: JSON.stringify(order) });

test("the order server behind the wrapper is untouched", limit, async (t) => {
  const kept = new Map<string, SupplierOrder>();
  const store = {
    size: 0,
    logSize: 0,
    repairedTail: false,
    get: (ref: string) => kept.get(ref),
    put: async (o: SupplierOrder) => void kept.set(o.ref, o),
    compact: async () => {},
    close: async () => {},
    [Symbol.asyncDispose]: async () => {},
  } satisfies OrderStore;
  const server = createOrderServer({ store, exportLines: () => Readable.from([]) });
  const health = createHealth();
  withProbes(server, health);
  const base = await listening(t, server);
  health.markReady();
  const post = await place(base);
  assert.equal(post.status, 201);
  assert.equal(post.headers.get("location"), "/orders/PO-1");
  assert.ok(post.headers.get("x-request-id")); // the request context still ran
  assert.equal(kept.get("PO-1")?.currency, "EUR");
  assert.equal((await answer(`${base}/orders/PO-1`)).status, 200);
  const health2 = await answer(`${base}/health`); // the order server's own route
  assert.equal(health2.text, '{"status":"ok"}');
  assert.equal((await answer(`${base}/nope`)).status, 404);
  // a target that new URL() refuses reaches the order server's 400, not a crash
  const port = Number(new URL(base).port);
  const bad = await new Promise<string>((resolve) => {
    http.get({ host: "127.0.0.1", port, path: "//[" }, (res) => {
      res.resume();
      res.on("end", () => resolve(String(res.statusCode)));
    });
  });
  assert.equal(bad, "400");
  health.markDraining(); // an order accepted while draining still gets its answer
  const late = await place(base);
  assert.equal(late.status, 201);
  assert.equal(late.headers.get("connection"), "close");
});
