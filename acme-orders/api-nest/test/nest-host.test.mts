// file: acme-orders/api-nest/test/nest-host.test.mts
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";
import { test } from "node:test";
import type { TestContext } from "node:test";
import { setTimeout as sleep } from "node:timers/promises";
import { NestApplication } from "@nestjs/core";
import { ConfigError } from "../../server/src/config.mts";
import { startApp } from "../../server/src/app/start-app.mts";
import type { Step } from "../../server/src/shutdown/shutdown.mts";
import { createNestHost } from "../src/nest-host.mts";
import { TOKEN, memoryStore, order, tempDir } from "./helpers.mts";
import type { Row } from "./helpers.mts";

const limit = { timeout: 30_000 };

// startApp on port 0 with Nest as its server. `extra` adds environment variables;
// `hook` adds the extra step that closes the Nest app, as serve-nest.mts does.
async function start(t: TestContext, extra: Record<string, string>, hook = true) {
  const env = {
    API_TOKEN: TOKEN,
    DATA_DIR: await tempDir(t),
    READINESS_GRACE_MS: "0",
    ...extra,
  };
  const host = createNestHost(env);
  const rows: Row[] = [];
  const codes: number[] = [];
  const extraSteps: Step[] = hook ? [{ name: "nest", run: () => host.close() }] : [];
  const app = await startApp(env, {
    port: 0,
    diag: false,
    sink: (line) => void rows.push(JSON.parse(line) as Row),
    exit: (code) => void codes.push(code),
    createServer: host.createServer,
    extraSteps,
  });
  t.after(async () => {
    app.server.close(); // a test that failed before the drain must not leak a listener
    await host.close();
  });
  return { app, host, rows, codes, url: `http://127.0.0.1:${app.port}` };
}

// What the log says, in order: the shutdown steps, and the Nest rows between them.
const trail = (rows: Row[]) =>
  rows.flatMap((r) =>
    r["msg"] === "shutdown step" ? [String(r["step"])]
      : String(r["msg"]).startsWith("api-nest") ? [String(r["msg"])] : []);

test("/health answers in Nest, the probes in front of it", limit, async (t) => {
  const { url, rows } = await start(t, {});
  const health = await fetch(`${url}/health`);
  assert.equal(health.status, 200);
  assert.deepEqual(await health.json(), { status: "ok" });
  assert.equal((await fetch(`${url}/livez`)).status, 200);
  assert.equal((await fetch(`${url}/readyz`)).status, 200);
  const ready = rows.map((r) => r["msg"]).filter((m) => m !== "shutdown step");
  assert.deepEqual(ready, ["api-nest ready", "listening", "handled"]);
});

test("the timeouts of the environment are on Nest's server", limit, async (t) => {
  const { app } = await start(t, {
    HEADERS_TIMEOUT_MS: "12345",
    REQUEST_TIMEOUT_MS: "23456",
    KEEP_ALIVE_TIMEOUT_MS: "3456",
  });
  assert.deepEqual(
    [app.server.headersTimeout, app.server.requestTimeout, app.server.keepAliveTimeout],
    [12345, 23456, 3456],
  );
});

test("shutdown: the store step, then the hooks; no hooks without the step", limit,
  async (t) => {
    const { app, host, rows, codes } = await start(t, {});
    assert.equal(await app.shutdown.run("test"), 0);
    assert.deepEqual(codes, [0]);
    assert.deepEqual(trail(rows),
      ["api-nest ready", "not ready", "drain", "store", "api-nest stopped", "nest"]);
    await assert.rejects(app.store.put(order("PO-1")), /the order store is closed/);
    await host.close(); // a second close does nothing
    assert.equal(trail(rows).filter((x) => x === "api-nest stopped").length, 1);
    const without = await start(t, {}, false);
    await without.app.shutdown.run("test");
    assert.deepEqual(trail(without.rows).slice(1), ["not ready", "drain", "store"]);
    await without.host.close(); // only now do the hooks run
    assert.deepEqual(trail(without.rows).slice(-1), ["api-nest stopped"]);
  });

test("createServer lends Nest the store it was given", limit, async (t) => {
  const dir = path.join(await tempDir(t), "data");
  let closes = 0;
  const store = { ...memoryStore(), close: async () => void (closes += 1) };
  const host = createNestHost({ API_TOKEN: TOKEN, DATA_DIR: dir });
  const server = await host.createServer({ store, exportLines: () => Readable.from([]) });
  t.after(() => host.close());
  assert.equal(server.listening, false); // the caller binds the port
  await host.close();
  assert.equal(closes, 0); // Nest never closes a borrowed store
  assert.equal(existsSync(dir), false); // an owning StoreModule would have made it
});

test("a bad environment rejects createServer instead of ending the process", limit,
  async () => {
    const host = createNestHost({ API_TOKEN: "short" });
    const options = { store: memoryStore(), exportLines: () => Readable.from([]) };
    await assert.rejects(host.createServer(options), ConfigError);
  });

test("createServer returns only after init() has finished", limit, async (t) => {
  let finished = false;
  const init = NestApplication.prototype.init; // a slow init: a moment, then the real one
  const slow = async function (this: NestApplication) {
    await sleep(30);
    const app = await init.call(this);
    finished = true;
    return app;
  };
  t.mock.method(NestApplication.prototype, "init", slow);
  const host = createNestHost({ API_TOKEN: TOKEN });
  await host.createServer({ store: memoryStore(), exportLines: () => Readable.from([]) });
  t.after(() => host.close());
  assert.equal(finished, true);
});

test("timeouts that are not given stay at Node's defaults", limit, async (t) => {
  const host = createNestHost({ API_TOKEN: TOKEN });
  const server = await host.createServer({
    store: memoryStore(),
    exportLines: () => Readable.from([]),
  });
  t.after(() => host.close());
  assert.deepEqual(
    [server.headersTimeout, server.requestTimeout, server.keepAliveTimeout],
    [60_000, 300_000, 5_000],
  );
});
