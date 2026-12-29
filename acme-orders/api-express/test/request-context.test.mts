// file: acme-orders/api-express/test/request-context.test.mts
import assert from "node:assert/strict";
import { once } from "node:events";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { test } from "node:test";
import type { TestContext } from "node:test";
import { setTimeout as sleep } from "node:timers/promises";
import express from "express";
import type { Request, Response } from "express";
import { getContext } from "../../server/src/context/request-context.mts";
import { requestContext } from "../src/middleware/request-context.mts";

const limit = { timeout: 30_000 };

// requestContext() first, then express.json(), then handlers that answer with the
// context they see, read after an await. The server is on port 0 and closed in t.after().
async function start(t: TestContext): Promise<string> {
  const app = express();
  app.use(requestContext());
  app.use(express.json());
  const answer = async (_req: Request, res: Response): Promise<void> => {
    await sleep(5); // a later turn of the event loop
    res.json(getContext() ?? "LOST");
  };
  app.get("/ctx", answer);
  app.post("/ctx", answer);
  const server = http.createServer(app);
  t.after(() => {
    server.closeAllConnections();
    server.close();
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}

test("the context is visible in an async handler after an await", limit, async (t) => {
  const url = await start(t);
  const res = await fetch(`${url}/ctx`, {
    headers: { "x-request-id": "r-1", "x-tenant-id": "t-9" },
  });
  assert.deepEqual(await res.json(), { requestId: "r-1", tenantId: "t-9" });
  assert.equal(res.headers.get("x-request-id"), "r-1");
});

test("the context survives express.json() on a two-packet body", limit, async (t) => {
  const url = await start(t);
  const body = await new Promise<string>((resolve, reject) => {
    const req = http.request(`${url}/ctx`, {
      method: "POST",
      agent: false,
      headers: {
        "content-type": "application/json",
        "content-length": 7,
        "x-request-id": "r-2",
      },
    }, (res) => {
      let text = "";
      res.setEncoding("utf8");
      res.on("data", (chunk: string) => void (text += chunk));
      res.on("end", () => resolve(text));
    });
    req.on("error", reject);
    req.write('{"a"'); // the parser waits for the rest
    void sleep(50).then(() => req.end(":1}"));
  });
  assert.deepEqual(JSON.parse(body), { requestId: "r-2", tenantId: "unknown" });
});

test("an unsafe tenant or id is replaced, a missing one defaulted", limit, async (t) => {
  const url = await start(t);
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
  const unsafe = await fetch(`${url}/ctx`, {
    headers: { "x-request-id": "bad id", "x-tenant-id": "t/../1" },
  });
  const seen = (await unsafe.json()) as { requestId: string; tenantId: string };
  assert.equal(seen.tenantId, "unknown");
  assert.match(seen.requestId, uuid);
  assert.equal(unsafe.headers.get("x-request-id"), seen.requestId);
  const none = (await (await fetch(`${url}/ctx`)).json()) as { tenantId: string };
  assert.equal(none.tenantId, "unknown");
  const long = await fetch(`${url}/ctx`, { headers: { "x-tenant-id": "t".repeat(65) } });
  assert.equal(((await long.json()) as { tenantId: string }).tenantId, "unknown");
});
