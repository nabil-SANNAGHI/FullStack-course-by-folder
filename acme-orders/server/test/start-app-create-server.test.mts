// file: acme-orders/server/test/start-app-create-server.test.mts
import assert from "node:assert/strict";
import http from "node:http";
import type { Server } from "node:http";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import type { TestContext } from "node:test";
import { setTimeout as sleep } from "node:timers/promises";
import { startApp } from "../src/app/start-app.mts";
import type { App } from "../src/app/start-app.mts";
import type { OrderServerOptions } from "../src/http/http-server.mts";
import type { Fields } from "../src/log/logger.mts";

// The createServer option of startApp (Section 5.1.12): the factory replaces
// createOrderServer, and everything else in startApp stays as Section 4.11.12 made it.
const limit = { timeout: 30_000 };
const TOKEN = "tok_fake1_abcdefghijklmnop";
const ENV = {
  API_TOKEN: TOKEN,
  READINESS_GRACE_MS: "0",
  BODY_LIMIT_BYTES: "2048",
  HEADERS_TIMEOUT_MS: "11000",
  REQUEST_TIMEOUT_MS: "22000",
  KEEP_ALIVE_TIMEOUT_MS: "3300",
  CHECK_INTERVAL_MS: "4400",
};

// A plain server whose own answer is 418, so a request that reaches it is recognised.
const plain = (): Server => http.createServer((_q, res) => void res.writeHead(418).end());

async function start(
  t: TestContext,
  createServer: (options: OrderServerOptions) => Server | Promise<Server>,
) {
  const dir = await mkdtemp(path.join(os.tmpdir(), "start-app-factory-"));
  const lines: Fields[] = [];
  t.after(() => rm(dir, { recursive: true, force: true }));
  const app = await startApp({ ...ENV, DATA_DIR: dir }, {
    port: 0,
    sink: (line) => void lines.push(JSON.parse(line) as Fields),
    exit: () => undefined,
    createServer,
  });
  t.after(() => void app.server.close()); // a test that failed before the drain
  return { app, lines };
}

test("the factory gets the options the configuration gives", limit, async (t) => {
  let seen: OrderServerOptions | undefined;
  const { app } = await start(t, (options) => {
    seen = options;
    return plain();
  });
  assert.ok(seen);
  assert.equal(seen.bodyLimit, 2048);
  assert.equal(seen.headersTimeout, 11_000);
  assert.equal(seen.requestTimeout, 22_000);
  assert.equal(seen.keepAliveTimeout, 3_300);
  assert.equal(seen.checkIntervalMs, 4_400);
  assert.equal(seen.store, app.store);
  assert.equal(typeof seen.logger?.info, "function");
  const order = { ref: "PO-1", tenantId: "t1", currency: "EUR", lines: [] };
  await app.store.put(order as never);
  let exported = "";
  for await (const chunk of seen.exportLines()) exported += String(chunk);
  assert.ok(exported.includes('"PO-1"')); // the log file under DATA_DIR
});

test("its server is the one returned, with probes, and is drained", limit, async (t) => {
  let made: Server | undefined;
  const { app, lines } = await start(t, () => (made = plain()));
  assert.equal(app.server, made);
  const base = `http://127.0.0.1:${app.port}`;
  assert.equal((await fetch(`${base}/livez`)).status, 200); // withProbes wrapped it
  assert.equal((await fetch(`${base}/readyz`)).status, 200);
  assert.equal((await fetch(`${base}/anything`)).status, 418); // its own listener
  await app.shutdown.run("test");
  const drained = lines.find((l) => l["msg"] === "drained");
  assert.equal(drained?.["forced"], false);
  assert.equal(app.server.listening, false);
});

test("an async factory is awaited, a rejecting one rejects", limit, async (t) => {
  let made: Server | undefined;
  const { app } = await start(t, async () => {
    await sleep(5);
    return (made = plain());
  });
  assert.equal(app.server, made);
  assert.equal((await fetch(`http://127.0.0.1:${app.port}/livez`)).status, 200);
  // The store was opened before the factory ran and stays open: startApp does not
  // undo its steps when it fails, as for a listen error.
  const dir = await mkdtemp(path.join(os.tmpdir(), "start-app-factory-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  let result: App | undefined;
  await assert.rejects(async () => {
    result = await startApp({ ...ENV, DATA_DIR: dir }, {
      port: 0,
      sink: () => undefined,
      exit: () => undefined,
      createServer: async () => {
        await sleep(5);
        throw new Error("no server today");
      },
    });
  }, /no server today/);
  assert.equal(result, undefined);
});
