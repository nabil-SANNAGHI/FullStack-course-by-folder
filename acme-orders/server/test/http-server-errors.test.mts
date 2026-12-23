// file: acme-orders/server/test/http-server-errors.test.mts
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
import { AppError } from "acme-orders";
import type { SupplierOrder } from "acme-orders";
import { createOrderServer, listen } from "../src/http/http-server.mts";
import type { OrderServerOptions } from "../src/http/http-server.mts";
import { createLogger } from "../src/log/logger.mts";
import type { Fields } from "../src/log/logger.mts";
import { openOrderStore } from "../src/store/file-store.mts";
import type { OrderStore } from "../src/store/file-store.mts";

// A hung wait fails its test after 30 s; t.after() closes the server and the store
// even then, so a failed test does not keep the runner alive.
const limit = { timeout: 30_000 };

const order: SupplierOrder = {
  ref: "PO-1",
  tenantId: "t1",
  currency: "EUR",
  lines: [{ sku: "MUG", quantity: 1, unitPrice: "9.50" }],
};

interface Env {
  readonly base: string;
  readonly port: number;
  readonly server: Server;
  readonly rows: Fields[];
  // Resolves once a log row matches; the test's time limit bounds the wait.
  readonly until: (match: (rows: Fields[]) => boolean) => Promise<void>;
}

async function withServer(
  t: TestContext,
  options: (store: OrderStore) => Partial<OrderServerOptions>,
  body: (env: Env) => Promise<void>,
): Promise<void> {
  const dir = await mkdtemp(path.join(os.tmpdir(), "http-errors-"));
  const store = await openOrderStore(dir);
  const rows: Fields[] = [];
  const waiting: Array<() => void> = [];
  const sink = (line: string): void => {
    rows.push(JSON.parse(line) as Fields);
    for (const wake of waiting.splice(0)) wake();
  };
  const until = async (match: (rows: Fields[]) => boolean): Promise<void> => {
    while (!match(rows)) await new Promise<void>((wake) => waiting.push(wake));
  };
  const server = createOrderServer({
    exportLines: () => Readable.from([]),
    store,
    logger: createLogger({ sink }),
    ...options(store),
  });
  t.after(async () => {
    server.closeAllConnections();
    server.close();
    await store.close();
    await rm(dir, { recursive: true, force: true });
  });
  const port = await listen(server);
  await body({ base: `http://127.0.0.1:${port}`, port, server, rows, until });
}

const post = (base: string, body: string, headers: Record<string, string> = {}) =>
  fetch(`${base}/orders`, { method: "POST", body, headers });

// A store whose put fails with `error`, as a bug or a disk fault would.
const failingPut = (error: unknown) => (store: OrderStore) => ({
  store: Object.create(store, {
    put: { value: async () => { throw error; } },
  }) as OrderStore,
});

// A bug and an AppError are alike on the wire: the code, never the message.
const faults: Array<[unknown, string, string]> = [
  [new TypeError("secret detail at /var/acme"), "INTERNAL", "secret detail at /var/acme"],
  [new AppError("SAVE_FAILED", "disk full at /var/acme"), "SAVE_FAILED", "disk full"],
];

test("a 5xx shows its code only; the log has the message", limit, async (t) => {
  for (const [fault, code, message] of faults) {
    await withServer(t, failingPut(fault), async ({ base, rows }) => {
      const headers = { "x-request-id": `fail-${code}` };
      const res = await post(base, JSON.stringify(order), headers);
      assert.equal(res.status, 500);
      const text = await res.text();
      assert.deepEqual(JSON.parse(text), { error: { code } });
      assert.ok(!text.includes("secret") && !text.includes("disk"));
      const row = rows.find((r) => r.level === "error");
      assert.equal(row?.requestId, `fail-${code}`);
      assert.equal(row?.code, code);
      assert.ok(String((row?.error as Fields).message).includes(message));
    });
  }
});

test("an operational 400 is logged at warn with its code", limit, async (t) => {
  await withServer(t, () => ({}), async ({ base, rows }) => {
    const headers = { "x-request-id": "bad-1", "x-tenant-id": "t-4" };
    const res = await post(base, "{nope", headers);
    assert.equal(res.status, 400);
    assert.equal(res.headers.get("content-type"), "application/json");
    assert.notEqual(res.headers.get("connection"), "close"); // only a 413 closes
    const row = rows.find((r) => r.msg === "request rejected");
    assert.equal(row?.level, "warn");
    assert.equal(row?.code, "BAD_JSON");
    assert.equal(row?.status, 400);
    assert.equal(row?.requestId, "bad-1");
    assert.equal(row?.tenantId, "t-4");
    assert.equal(rows.some((r) => r.level === "error"), false);
  });
});

test("the access line has the request id, tenant and status", limit, async (t) => {
  await withServer(t, () => ({}), async ({ base, until, rows }) => {
    const headers = { "x-request-id": "acc-1", "x-tenant-id": "t-9" };
    const res = await post(base, JSON.stringify(order), headers);
    assert.equal(res.status, 201);
    await until((all) => all.some((r) => r.msg === "access"));
    const access = rows.find((r) => r.msg === "access");
    assert.equal(access?.requestId, "acc-1");
    assert.equal(access?.tenantId, "t-9");
    assert.equal(access?.method, "POST");
    assert.equal(access?.status, 201);
    // a missing tenant header, and one that is not a plain token, log as unknown
    await fetch(`${base}/health`, { headers: { "x-request-id": "t-none" } });
    const odd = { "x-request-id": "t-odd", "x-tenant-id": "has a space" };
    await fetch(`${base}/health`, { headers: odd });
    await until((all) => all.filter((r) => r.msg === "access").length === 3);
    for (const id of ["t-none", "t-odd"]) {
      const row = rows.find((r) => r.msg === "access" && r.requestId === id);
      assert.equal(row?.tenantId, "unknown", id);
    }
  });
});

test("a request id of 64 chars is kept; 65 or odd ones replaced", limit, async (t) => {
  await withServer(t, () => ({}), async ({ base }) => {
    const kept = "a".repeat(64);
    const first = await fetch(`${base}/health`, { headers: { "x-request-id": kept } });
    assert.equal(first.headers.get("x-request-id"), kept);
    for (const bad of ["a".repeat(65), "has a space"]) {
      const res = await fetch(`${base}/health`, { headers: { "x-request-id": bad } });
      assert.match(res.headers.get("x-request-id") ?? "", /^[0-9a-f-]{36}$/);
    }
  });
});

test("a client that leaves mid-export is logged at info, not error", limit, async (t) => {
  const source = new Readable({ read() {} });
  source.push('{"ref":"A"}\n'); // one line, then the stream never ends
  await withServer(t, () => ({ exportLines: () => source }), async (env) => {
    const ctl = new AbortController();
    const res = await fetch(`${env.base}/orders/export`, { signal: ctl.signal });
    await res.body!.getReader().read();
    ctl.abort();
    await env.until((all) => all.some((r) => r.msg === "client left"));
    const row = env.rows.find((r) => r.msg === "client left");
    assert.equal(row?.level, "info");
    assert.equal(row?.code, "ERR_STREAM_PREMATURE_CLOSE");
    assert.equal(env.rows.some((r) => r.level === "error"), false);
  });
});

test("a client that resets mid-body gets no response", limit, async (t) => {
  await withServer(t, () => ({}), async ({ port, server, until, rows }) => {
    // created before the request, so the event cannot be missed (Section 4.2.12)
    const request = once(server, "request");
    const socket = net.connect(port, "127.0.0.1");
    socket.on("error", () => {});
    socket.write('POST /orders HTTP/1.1\r\nHost: x\r\nContent-Length: 100\r\n\r\n{"ref"');
    const [, res] = await request;
    const closed = once(res, "close");
    socket.resetAndDestroy();
    await closed;
    assert.equal(res.headersSent, false);
    await until((all) => all.some((r) => r.msg === "client left"));
    const row = rows.find((r) => r.msg === "client left");
    assert.equal(row?.level, "info");
    assert.equal(row?.code, "ECONNRESET");
    assert.equal(rows.some((r) => r.level === "error"), false);
  });
});

test("a client that leaves keeps its request id on the access line", limit, async (t) => {
  const source = new Readable({ read() {} });
  source.push('{"ref":"A"}\n'); // one line, then the stream never ends
  await withServer(t, () => ({ exportLines: () => source }), async (env) => {
    const head = (path: string, id: string, more = "") =>
      `${path} HTTP/1.1\r\nHost: x\r\nx-request-id: ${id}\r\n${more}\r\n`;
    // mid-body: 100 bytes announced, 6 sent
    const body = net.connect(env.port, "127.0.0.1");
    body.on("error", () => {});
    const arrived = once(env.server, "request");
    body.write(head("POST /orders", "gone-body", "Content-Length: 100\r\n") + '{"ref"');
    await arrived;
    body.resetAndDestroy();
    // mid-export: the first line has arrived, the export goes on
    const exp = net.connect(env.port, "127.0.0.1");
    exp.on("error", () => {});
    exp.write(head("GET /orders/export", "gone-export"));
    await once(exp, "data");
    exp.resetAndDestroy();
    await env.until((all) => all.filter((r) => r.msg === "access").length === 2);
    const ids = env.rows.filter((r) => r.msg === "access").map((r) => r.requestId);
    assert.deepEqual(ids.sort(), ["gone-body", "gone-export"]);
  });
});
