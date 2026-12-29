// file: acme-orders/api-contract/order-api.suite.mts
// The behaviour every implementation of the order API keeps. Each case starts its own
// instance on port 0 and closes it in t.after(), which also runs when a case is
// cancelled. A body that is too big, bad JSON, an empty body, a bad %-escape, a
// throwing handler, HEAD and OPTIONS are not here: the Express app answers them
// differently until Chapter 5.2 (Section 5.1.11 lists the differences). The last four
// cases (an unknown path, strict paths, the request id) were added in Section 5.1.12.
import assert from "node:assert/strict";
import { test } from "node:test";
import type { TestContext } from "node:test";

export interface RunningApi {
  readonly url: string;
  close(): Promise<void>;
}

export type StartApi = () => Promise<RunningApi>;

const limit = { timeout: 30_000 };

const order = (ref: string) => ({
  ref,
  tenantId: "t1",
  currency: "EUR",
  lines: [{ sku: "MUG", quantity: 1, unitPrice: "9.50" }],
});

const post = (url: string, body: unknown) =>
  fetch(`${url}/orders`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });

const codeOf = async (res: Response): Promise<string> =>
  ((await res.json()) as { error: { code: string } }).error.code;

export function describeOrderApi(name: string, start: StartApi): void {
  async function api(t: TestContext): Promise<string> {
    const running = await start();
    t.after(() => running.close());
    return running.url;
  }

  test(`${name}: GET /health is 200 {"status":"ok"}`, limit, async (t) => {
    const res = await fetch(`${await api(t)}/health`);
    assert.equal(res.status, 200);
    assert.ok(res.headers.get("content-type")?.startsWith("application/json"));
    assert.deepEqual(await res.json(), { status: "ok" });
    // Express adds this header unless it is switched off; the Part 04 server has none.
    assert.equal(res.headers.get("x-powered-by"), null);
  });

  test(`${name}: POST /orders is 201 with Location and { ref }`, limit, async (t) => {
    const res = await post(await api(t), order("PO-1"));
    assert.equal(res.status, 201);
    assert.equal(res.headers.get("location"), "/orders/PO-1");
    assert.deepEqual(await res.json(), { ref: "PO-1" });
  });

  test(`${name}: POST then GET returns the stored order`, limit, async (t) => {
    const url = await api(t);
    await post(url, order("PO-2"));
    const res = await fetch(`${url}/orders/PO-2`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("etag"), null); // Express adds one unless it is off
    const stored = (await res.json()) as { ref: string; currency: string };
    assert.equal(stored.ref, "PO-2");
    assert.equal(stored.currency, "EUR");
  });

  test(`${name}: an invalid order is 400 INVALID_ORDER`, limit, async (t) => {
    const res = await post(await api(t), { ref: "PO-3" });
    assert.equal(res.status, 400);
    assert.equal(await codeOf(res), "INVALID_ORDER");
  });

  test(`${name}: an unknown ref is 404 NOT_FOUND`, limit, async (t) => {
    const res = await fetch(`${await api(t)}/orders/PO-404`);
    assert.equal(res.status, 404);
    assert.equal(await codeOf(res), "NOT_FOUND");
  });

  test(`${name}: a ref with %2F round-trips`, limit, async (t) => {
    const url = await api(t);
    const created = await post(url, order("A/B"));
    assert.equal(created.headers.get("location"), "/orders/A%2FB");
    const res = await fetch(`${url}/orders/A%2FB`);
    assert.equal(res.status, 200);
    assert.equal(((await res.json()) as { ref: string }).ref, "A/B");
  });

  test(`${name}: GET /orders/export is NDJSON of every order`, limit, async (t) => {
    const url = await api(t);
    await post(url, order("PO-4"));
    await post(url, order("PO-5"));
    const res = await fetch(`${url}/orders/export`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("content-type"), "application/x-ndjson");
    const rows = (await res.text()).trim().split("\n");
    const refs = rows.map((row) => (JSON.parse(row) as { ref: string }).ref);
    assert.deepEqual(refs, ["PO-4", "PO-5"]);
  });

  const wrong: [string, string, string][] = [
    ["GET", "/orders", "POST"],
    ["POST", "/health", "GET"],
    ["POST", "/orders/PO-1", "GET"],
    ["POST", "/orders/export", "GET"],
  ];
  for (const [method, path, allow] of wrong) {
    test(`${name}: ${method} ${path} is 405 with Allow ${allow}`, limit, async (t) => {
      // A POST carries a body that is not JSON: a 405 never reads the body.
      const body = method === "POST" ? "{" : undefined;
      const headers = { "content-type": "application/json" };
      const res = await fetch(`${await api(t)}${path}`, { method, headers, body });
      assert.equal(res.status, 405);
      assert.equal(res.headers.get("allow"), allow);
      assert.equal(await codeOf(res), "METHOD_NOT_ALLOWED");
    });
  }

  test(`${name}: an unknown path is 404 NOT_FOUND`, limit, async (t) => {
    const res = await fetch(`${await api(t)}/nowhere`);
    assert.equal(res.status, 404);
    assert.ok(res.headers.get("content-type")?.startsWith("application/json"));
    assert.equal(await codeOf(res), "NOT_FOUND");
  });

  // "/orders/" is not "/orders", and "/ORDERS/PO-1" is not "/orders/PO-1".
  test(`${name}: a trailing slash or another case is 404`, limit, async (t) => {
    const url = await api(t);
    await post(url, order("PO-1"));
    for (const path of ["/orders/", "/ORDERS/PO-1", "/orders/export/", "/Health"]) {
      const res = await fetch(`${url}${path}`);
      assert.equal(res.status, 404, path);
      assert.equal(await codeOf(res), "NOT_FOUND", path);
    }
  });

  test(`${name}: a safe x-request-id is echoed`, limit, async (t) => {
    const url = await api(t);
    for (const id of ["req-1.a_B", "a", "x".repeat(64)]) {
      const res = await fetch(`${url}/health`, { headers: { "x-request-id": id } });
      assert.equal(res.headers.get("x-request-id"), id);
    }
  });

  test(`${name}: an unsafe or missing x-request-id becomes a UUID`, limit, async (t) => {
    const url = await api(t);
    const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
    const seen = new Set<string>();
    for (const sent of [undefined, "", "has space", "x".repeat(65), "a/b"]) {
      const headers = sent === undefined ? undefined : { "x-request-id": sent };
      const res = await fetch(`${url}/health`, { headers });
      const id = res.headers.get("x-request-id") ?? "";
      assert.match(id, uuid, `sent ${sent}`);
      seen.add(id);
    }
    assert.equal(seen.size, 5); // a new id each time
  });
}
