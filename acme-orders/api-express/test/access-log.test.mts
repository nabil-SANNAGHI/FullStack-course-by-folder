// file: acme-orders/api-express/test/access-log.test.mts
import assert from "node:assert/strict";
import { once } from "node:events";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { test } from "node:test";
import type { TestContext } from "node:test";
import { setTimeout as sleep } from "node:timers/promises";
import express from "express";
import { createLogger } from "../../server/src/log/logger.mts";
import type { Fields } from "../../server/src/log/logger.mts";
import { accessLog } from "../src/middleware/access-log.mts";
import { notFound } from "../src/middleware/not-found.mts";
import { requestContext } from "../src/middleware/request-context.mts";

const limit = { timeout: 30_000 };

// The real layers around two routes: /orders/:ref answers at once, /hang never does.
// The logger's lines are kept; `until` waits (bounded) for n of them.
async function start(t: TestContext) {
  const lines: Fields[] = [];
  const logger = createLogger({ sink: (line) => void lines.push(JSON.parse(line)) });
  const app = express();
  app.use(requestContext());
  app.use(accessLog(logger));
  app.get("/orders/:ref", (req, res) => void res.json({ ref: req.params.ref }));
  app.get("/hang", () => undefined); // a handler that never answers
  app.use(notFound);
  const server = http.createServer(app);
  t.after(() => {
    server.closeAllConnections();
    server.close();
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const until = async (n: number): Promise<void> => {
    for (let i = 0; i < 2_000 && lines.length < n; i++) await sleep(10);
    assert.equal(lines.length, n);
  };
  return { url, lines, until };
}

test("one line per request, with the id from the context", limit, async (t) => {
  const { url, lines, until } = await start(t);
  const res = await fetch(`${url}/orders/PO-1`, {
    headers: { "x-request-id": "r-1", "x-tenant-id": "t-9" },
  });
  assert.equal(res.status, 200);
  await until(1);
  assert.equal(lines[0]?.["msg"], "access");
  assert.equal(lines[0]?.["level"], "info");
  assert.equal(lines[0]?.["requestId"], "r-1"); // read from the context, not passed
  assert.equal(lines[0]?.["tenantId"], "t-9");
  assert.equal(lines[0]?.["method"], "GET");
  assert.equal(lines[0]?.["status"], 200);
  assert.equal(lines[0]?.["route"], "/orders/:ref"); // the pattern, not "/orders/PO-1"
});

test("a request no route answers is logged with its 404", limit, async (t) => {
  const { url, lines, until } = await start(t);
  const res = await fetch(`${url}/nowhere`);
  assert.equal(res.status, 404);
  await until(1);
  assert.equal(lines[0]?.["status"], 404);
  assert.equal("route" in (lines[0] ?? {}), false); // no route matched
  assert.equal(typeof lines[0]?.["requestId"], "string");
});

test("an aborted request is logged once, with Node's status", limit, async (t) => {
  const { url, lines, until } = await start(t);
  const controller = new AbortController();
  const aborted = fetch(`${url}/hang`, {
    headers: { "x-request-id": "gone" },
    signal: controller.signal,
  }).catch(() => "aborted");
  await sleep(50); // the request has reached the server
  controller.abort();
  await aborted;
  await until(1);
  assert.equal(lines[0]?.["requestId"], "gone"); // the listener is bound (5.1.8)
  assert.equal(lines[0]?.["status"], 200); // nothing was sent: Node's default
  await fetch(`${url}/orders/PO-2`); // a later line proves no second one came
  await until(2);
  assert.equal(lines[1]?.["route"], "/orders/:ref");
});
