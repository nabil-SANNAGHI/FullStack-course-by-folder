// file: acme-orders/server/test/http-server.test.mts
import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import type { Server } from "node:http";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { Readable } from "node:stream";
import { test } from "node:test";
import type { TestContext } from "node:test";
import type { SupplierOrder } from "acme-orders";
import { ServerEvents, withEvents } from "../src/events/server-events.mts";
import { createOrderServer, listen } from "../src/http/http-server.mts";
import type { OrderServerOptions } from "../src/http/http-server.mts";
import { openOrderStore } from "../src/store/file-store.mts";
import type { OrderStore } from "../src/store/file-store.mts";

// A hung wait fails its test after 30 s. The cleanup is registered with t.after(), which
// runs when the test is cancelled too, so a failed test does not keep the process alive.
const limit = { timeout: 30_000 };

const order = (ref: string): SupplierOrder => ({
  ref,
  tenantId: "t1",
  currency: "EUR",
  lines: [{ sku: "MUG", quantity: 1, unitPrice: "9.50" }],
});

interface Env {
  readonly base: string;
  readonly port: number;
  readonly server: Server;
  readonly store: OrderStore;
  readonly events: ServerEvents;
}

// A real store in a temporary folder and a real server on port 0, both removed when the
// test ends, whether it passed, failed or hit its time limit.
async function withServer(
  t: TestContext,
  options: Partial<OrderServerOptions>,
  body: (env: Env) => Promise<void>,
): Promise<void> {
  const dir = await mkdtemp(path.join(os.tmpdir(), "http-server-"));
  const events = new ServerEvents();
  const store = withEvents(await openOrderStore(dir), events);
  const server = createOrderServer({
    exportLines: () => Readable.from([]),
    ...options,
    store,
  });
  t.after(async () => {
    server.closeAllConnections();
    server.close();
    await store.close();
    await rm(dir, { recursive: true, force: true });
  });
  const port = await listen(server);
  await body({ base: `http://127.0.0.1:${port}`, port, server, store, events });
}

const codeOf = async (res: Response): Promise<string> =>
  ((await res.json()) as { error: { code: string } }).error.code;

const post = (base: string, body: string, headers: Record<string, string> = {}) =>
  fetch(`${base}/orders`, { method: "POST", body, headers });

test("a valid POST is 201 with location, id echo and is stored", limit, async (t) => {
  await withServer(t, {}, async ({ base, store }) => {
    const res = await post(base, JSON.stringify(order("PO-1")), {
      "x-request-id": "demo-1",
    });
    assert.equal(res.status, 201);
    assert.equal(res.headers.get("location"), "/orders/PO-1");
    assert.equal(res.headers.get("x-request-id"), "demo-1");
    assert.equal(store.get("PO-1")?.currency, "EUR");
    const other = await post(base, JSON.stringify(order("PO-2")), {
      "x-request-id": "not safe!", // a space and a "!" are outside the pattern
    });
    assert.match(other.headers.get("x-request-id") ?? "", /^[0-9a-f-]{36}$/);
  });
});

test("bad JSON and a bad order are 400 and store nothing", limit, async (t) => {
  await withServer(t, {}, async ({ base, store }) => {
    const notJson = await post(base, "{nope");
    assert.equal(notJson.status, 400);
    assert.equal(await codeOf(notJson), "BAD_JSON");
    const bad = await post(base, JSON.stringify({ ref: "PO-1" }));
    assert.equal(bad.status, 400);
    assert.equal(await codeOf(bad), "INVALID_ORDER");
    assert.equal(store.size, 0);
  });
});

test("an oversize body is 413 declared and chunked, and closes", limit, async (t) => {
  await withServer(t, { bodyLimit: 64 }, async ({ base, store }) => {
    const declared = await post(base, "x".repeat(200));
    assert.equal(declared.status, 413);
    assert.equal(declared.headers.get("connection"), "close");
    const chunk = new Uint8Array(20);
    let sent = 0;
    const stream = new ReadableStream<Uint8Array>({
      pull(controller) {
        if (sent++ < 5) controller.enqueue(chunk);
        else controller.close();
      },
    });
    const chunked = await fetch(`${base}/orders`, {
      method: "POST",
      body: stream,
      duplex: "half",
    } as RequestInit);
    assert.equal(chunked.status, 413);
    assert.equal(chunked.headers.get("connection"), "close");
    assert.equal(store.size, 0);
  });
});

test("404, 405 with allow, and /health", limit, async (t) => {
  await withServer(t, {}, async ({ base }) => {
    assert.equal((await fetch(`${base}/health`)).status, 200);
    assert.equal((await fetch(`${base}/orders/NOPE`)).status, 404);
    assert.equal((await fetch(`${base}/elsewhere`)).status, 404);
    const wrong = await fetch(`${base}/orders`);
    assert.equal(wrong.status, 405);
    assert.equal(wrong.headers.get("allow"), "POST");
  });
});

test("a method other than GET on /health is 405", limit, async (t) => {
  await withServer(t, {}, async ({ base }) => {
    const res = await fetch(`${base}/health`, { method: "POST", body: "{}" });
    assert.equal(res.status, 405);
    assert.equal(res.headers.get("allow"), "GET");
  });
});

// fetch would repair these targets, so a raw socket sends them as they are.
async function rawReply(port: number, target: string): Promise<string> {
  const socket = net.connect(port, "127.0.0.1");
  let reply = "";
  socket.setEncoding("utf8").on("data", (text: string) => (reply += text));
  socket.write(`GET ${target} HTTP/1.1\r\nHost: x\r\nConnection: close\r\n\r\n`);
  await once(socket, "close");
  return reply;
}

test("a request target that cannot be decoded or parsed is 400", limit, async (t) => {
  await withServer(t, {}, async ({ port }) => {
    for (const target of ["/orders/%E0%A4%A", "//["]) {
      const reply = await rawReply(port, target);
      assert.ok(reply.startsWith("HTTP/1.1 400"), `${target}: ${reply}`);
      assert.ok(reply.includes('"BAD_URL"'), `${target}: ${reply}`);
    }
  });
});

test("the export streams the source as NDJSON", limit, async (t) => {
  const lines = ['{"ref":"A"}\n', '{"ref":"B"}\n'];
  await withServer(t, { exportLines: () => Readable.from(lines) }, async ({ base }) => {
    const res = await fetch(`${base}/orders/export`);
    assert.equal(res.headers.get("content-type"), "application/x-ndjson");
    assert.equal(await res.text(), lines.join(""));
  });
});

test("a client that leaves destroys the export source", limit, async (t) => {
  const source = new Readable({ read() {} });
  source.push('{"ref":"A"}\n'); // one line, then the stream never ends
  await withServer(t, { exportLines: () => source }, async ({ base }) => {
    const ctl = new AbortController();
    const res = await fetch(`${base}/orders/export`, { signal: ctl.signal });
    const reader = res.body!.getReader();
    await reader.read();
    // once() would reject on the premature-close 'error'; a plain listener waits
    const closed = new Promise((done) => source.once("close", done));
    source.on("error", () => {});
    ctl.abort();
    await closed;
    assert.ok(source.destroyed);
  });
});

test("a slow head is 408 and never reaches a route", limit, async (t) => {
  const timeouts = { headersTimeout: 100, requestTimeout: 200, checkIntervalMs: 20 };
  await withServer(t, timeouts, async ({ port, server }) => {
    let routed = 0;
    server.on("request", () => routed++);
    const socket = net.connect(port, "127.0.0.1");
    let reply = "";
    socket.setEncoding("utf8").on("data", (text: string) => (reply += text));
    socket.write("POST /orders HTTP/1.1\r\nHost: x\r\n"); // the head never ends
    await once(socket, "close");
    assert.ok(reply.startsWith("HTTP/1.1 408"), reply);
    assert.equal(routed, 0);
  });
});

test("ten concurrent POSTs each keep their own request id", limit, async (t) => {
  await withServer(t, {}, async ({ base, events }) => {
    const stored = new Map<string, string | undefined>();
    events.on("order.stored", (e) => stored.set(e.ref, e.requestId));
    const replies = await Promise.all(
      Array.from({ length: 10 }, async (_, i) => {
        const headers: Record<string, string> = {};
        if (i < 5) headers["x-request-id"] = `client-${i}`;
        const res = await post(base, JSON.stringify(order(`PO-${i}`)), headers);
        return { i, id: res.headers.get("x-request-id") };
      }),
    );
    for (const { i, id } of replies) {
      assert.equal(stored.get(`PO-${i}`), id); // the id the context carried
      if (i < 5) assert.equal(id, `client-${i}`);
    }
    assert.equal(new Set(replies.map((r) => r.id)).size, 10);
  });
});
