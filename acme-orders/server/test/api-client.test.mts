// file: acme-orders/server/test/api-client.test.mts
import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { test } from "node:test";
import type { TestContext } from "node:test";
import { AppError } from "acme-orders";
import type { SupplierOrder } from "acme-orders";
import { withContext } from "../src/context/request-context.mts";
import { createApiClient } from "../src/http/api-client.mts";

// A hung wait fails its test after 30 s. The cleanup is registered with t.after(), which
// runs when the test is cancelled too, so a failed test does not keep the process alive.
const limit = { timeout: 30_000 };

const order: SupplierOrder = {
  ref: "PO-1",
  tenantId: "t1",
  currency: "EUR",
  lines: [{ sku: "MUG", quantity: 1, unitPrice: "9.50" }],
};

type Handler = (req: IncomingMessage, res: ServerResponse, call: number) => void;

// A server whose answer each test writes; it counts the requests it received.
async function serving(
  t: TestContext,
  handler: Handler,
  body: (baseUrl: string, calls: () => number) => Promise<void>,
): Promise<void> {
  let calls = 0;
  const server = createServer((req, res) => handler(req, res, ++calls));
  t.after(() => {
    server.closeAllConnections();
    server.close();
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const { port } = server.address() as AddressInfo;
  await body(`http://127.0.0.1:${port}`, () => calls);
}

const fast = { timeoutMs: 2_000, baseDelayMs: 1 };

test("a found order is returned, a missing one is undefined", limit, async (t) => {
  await serving(
    t,
    (req, res) => {
      if (req.url === "/orders/PO-1") res.end(JSON.stringify(order));
      else res.writeHead(404).end();
    },
    async (baseUrl) => {
      const client = createApiClient({ baseUrl, ...fast });
      assert.deepEqual(await client.getOrder("PO-1"), order);
      assert.equal(await client.getOrder("PO-2"), undefined);
    },
  );
});

test("a 503 is retried until the server answers", limit, async (t) => {
  await serving(
    t,
    (_req, res, call) => (call < 3 ? res.writeHead(503).end() : res.end("{}")),
    async (baseUrl, calls) => {
      const client = createApiClient({ baseUrl, ...fast });
      await client.putOrder(order);
      assert.equal(calls(), 3);
    },
  );
});

test("a 400 is not retried", limit, async (t) => {
  await serving(
    t,
    (_req, res) => res.writeHead(400).end("no"),
    async (baseUrl, calls) => {
      const client = createApiClient({ baseUrl, ...fast });
      await assert.rejects(client.putOrder(order), { code: "INVALID_INPUT" });
      assert.equal(calls(), 1);
    },
  );
});

test("a refused connection fails every try as unavailable", limit, async (t) => {
  const closed = createServer();
  closed.listen(0, "127.0.0.1");
  await once(closed, "listening");
  const { port } = closed.address() as AddressInfo;
  closed.close();
  await once(closed, "close");
  const client = createApiClient({ baseUrl: `http://127.0.0.1:${port}`, ...fast });
  await assert.rejects(client.getOrder("PO-1"), (error: unknown) => {
    assert.ok(error instanceof AggregateError);
    assert.equal(error.errors.length, 3);
    const last = error.errors[2];
    assert.ok(last instanceof AppError);
    assert.equal(last.code, "SUPPLIER_UNAVAILABLE");
    const cause = (last.cause as Error).cause as NodeJS.ErrnoException;
    assert.equal(cause.code, "ECONNREFUSED");
    return true;
  });
});

test("a server that never answers hits the per-try deadline", limit, async (t) => {
  await serving(
    t,
    () => undefined, // the response is never written
    async (baseUrl, calls) => {
      const client = createApiClient({
        baseUrl,
        timeoutMs: 50,
        baseDelayMs: 1,
        attempts: 2,
      });
      await assert.rejects(client.getOrder("PO-1"), (error: unknown) => {
        assert.ok(error instanceof AggregateError);
        const first = error.errors[0] as AppError;
        assert.equal(first.code, "SUPPLIER_UNAVAILABLE");
        assert.equal((first.cause as Error).name, "TimeoutError");
        return true;
      });
      assert.equal(calls(), 2);
    },
  );
});

test("a caller's abort stops at once and is not retried", limit, async (t) => {
  await serving(
    t,
    () => undefined,
    async (baseUrl, calls) => {
      const client = createApiClient({ baseUrl, ...fast });
      const controller = new AbortController();
      const result = client.getOrder("PO-1", controller.signal);
      const settled = assert.rejects(result, { name: "AbortError" });
      // wait for the server to see the request: a count, not a clock
      while (calls() === 0) await new Promise((resolve) => setImmediate(resolve));
      controller.abort();
      await settled;
      assert.equal(calls(), 1);
    },
  );
});

test("the request id of the context travels in x-request-id", limit, async (t) => {
  const seen: Array<string | string[] | undefined> = [];
  await serving(
    t,
    (req, res) => {
      seen.push(req.headers["x-request-id"]);
      res.end("{}");
    },
    async (baseUrl) => {
      const client = createApiClient({ baseUrl, ...fast });
      const context = { requestId: "req-7", tenantId: "t1" };
      await withContext(context, () => client.putOrder(order));
      await client.putOrder(order);
      assert.deepEqual(seen, ["req-7", undefined]);
    },
  );
});
