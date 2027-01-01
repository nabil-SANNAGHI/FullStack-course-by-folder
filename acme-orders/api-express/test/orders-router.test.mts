// file: acme-orders/api-express/test/orders-router.test.mts
import assert from "node:assert/strict";
import http from "node:http";
import { test } from "node:test";
import type { TestContext } from "node:test";
import type { SupplierOrder } from "acme-orders";
import { listen } from "../../server/src/http/http-server.mts";
import { silentLogger } from "../../server/src/log/logger.mts";
import { createApp } from "../src/create-app.mts";
import type { AppDeps } from "../src/create-app.mts";
import { createFakeRepository } from "./fake-repository.mts";
import type { Failures } from "./fake-repository.mts";

const limit = { timeout: 30_000 };

const sample: SupplierOrder = {
  ref: "PO-1",
  tenantId: "t1",
  currency: "EUR",
  lines: [{ sku: "MUG", quantity: 1, unitPrice: "9.50" }],
};

// The whole app over the by-hand fake (no file store), on a real server.
async function serve(
  t: TestContext,
  failures: Failures = {},
  options: Partial<AppDeps> = {},
): Promise<string> {
  const repository = createFakeRepository([sample], failures);
  const server = http.createServer(
    createApp({ repository, logger: silentLogger, ...options }),
  );
  t.after(() => {
    server.closeAllConnections();
    server.close();
  });
  return `http://127.0.0.1:${await listen(server)}`;
}

test("/orders/export is not captured by :ref", limit, async (t) => {
  const res = await fetch(`${await serve(t)}/orders/export`);
  assert.equal(res.status, 200);
  assert.equal(await res.text(), `${JSON.stringify(sample)}\n`);
});

// The body of a POST, declared (a string: Content-Length) or chunked (a stream).
function post(url: string, body: string | ReadableStream<Uint8Array>) {
  const init: RequestInit & { duplex?: "half" } = {
    method: "POST",
    headers: { "content-type": "application/json" },
    body,
  };
  if (typeof body !== "string") init.duplex = "half";
  return fetch(`${url}/orders`, init);
}

test("a body over the limit is 413: declared, chunked and by default", limit,
  async (t) => {
    const url = await serve(t, {}, { bodyLimit: 10 });
    const declared = await post(url, JSON.stringify(sample));
    assert.equal(declared.status, 413);
    assert.ok(declared.headers.get("content-type")?.startsWith("application/json"));
    const body = (await declared.json()) as { error: { code: string } };
    assert.equal(body.error.code, "BODY_TOO_LARGE");
    // no Content-Length: only the parser's own limit can stop this one
    const chunked = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new TextEncoder().encode(JSON.stringify(sample)));
        controller.close();
      },
    });
    assert.equal((await post(url, chunked)).status, 413);
    // the default limit is 1 MiB: not valid JSON, so the last byte that fits is a 400
    const standard = await serve(t);
    const bodyOf = (size: number) => "x".repeat(size);
    assert.equal((await post(standard, bodyOf(1_048_576))).status, 400);
    assert.equal((await post(standard, bodyOf(1_048_577))).status, 413);
  });

test("a wrong content-type leaves req.body unset: 400", limit, async (t) => {
  const res = await fetch(`${await serve(t)}/orders`, {
    method: "POST",
    headers: { "content-type": "text/plain" },
    body: JSON.stringify(sample),
  });
  assert.equal(res.status, 400);
  const body = (await res.json()) as { error: { code: string } };
  assert.equal(body.error.code, "INVALID_ORDER");
});

test("a rejecting put is 500 INTERNAL, with no try/catch", limit, async (t) => {
  const url = await serve(t, { put: new Error("disk full") });
  const res = await fetch(`${url}/orders`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(sample),
  });
  assert.equal(res.status, 500);
  assert.equal(res.headers.get("location"), null); // nothing was stored: no Location
  assert.equal(await res.text(), '{"error":{"code":"INTERNAL"}}'); // no "disk full"
});

test("HEAD /orders/PO-1 is 200: Express answers it from the GET", limit, async (t) => {
  const res = await fetch(`${await serve(t)}/orders/PO-1`, { method: "HEAD" });
  assert.equal(res.status, 200);
  assert.equal(await res.text(), "");
});
