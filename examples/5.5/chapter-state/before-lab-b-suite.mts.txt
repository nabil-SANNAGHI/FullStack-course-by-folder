// file: acme-orders/api-contract/order-api.suite.mts
// The behaviour every implementation of the order API keeps. Each case starts its own
// instance on port 0 and closes it in t.after(), which also runs when a case is
// cancelled. A scenario says how the fixture breaks (Section 5.2.11). An empty body,
// HEAD and OPTIONS are not here: the two servers still answer them differently
// (Section 5.2.11 prints the differences). The cases that follow the two-server errors
// (an unknown path, strict paths, the request id) were added in Section 5.1.12, and
// the list cases run only where `features.list` says the server has the list, and the
// cases that need the request pipeline run unless `features.pipeline` is false.
import assert from "node:assert/strict";
import { once } from "node:events";
import net from "node:net";
import { test } from "node:test";
import type { TestContext } from "node:test";

export interface RunningApi {
  readonly url: string;
  close(): Promise<void>;
}

export type Scenario = "normal" | "small-limit" | "failing-put" | "failing-export";

export type StartApi = (scenario?: Scenario) => Promise<RunningApi>;

export interface ApiFeatures {
  readonly list?: boolean; // GET /orders pages through the orders (Section 5.2.11)
  // false: the app has no request pipeline yet, so the cases that need one are
  // skipped, each with its reason (Section 5.4.12). Absent: every case runs.
  readonly pipeline?: boolean;
  // Headers every request of the suite carries: the stub token of an app whose routes
  // are guarded (Section 5.5.11). Absent: none, as for the two servers.
  readonly headers?: Readonly<Record<string, string>>;
}

const always = { timeout: 30_000 };

const order = (ref: string) => ({
  ref,
  tenantId: "t1",
  currency: "EUR",
  lines: [{ sku: "MUG", quantity: 1, unitPrice: "9.50" }],
});

type Send = (url: string, init?: RequestInit) => Promise<Response>;

const postWith = (send: Send) => (url: string, body: unknown) =>
  send(`${url}/orders`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });

const codeOf = async (res: Response): Promise<string> =>
  ((await res.json()) as { error: { code: string } }).error.code;

export function describeOrderApi(
  name: string,
  start: StartApi,
  features: ApiFeatures = {},
): void {
  const base = features.headers ?? {};
  const fetch: Send = (url, init = {}) => globalThis.fetch(url, {
    ...init,
    headers: { ...base, ...(init.headers as Record<string, string> | undefined) },
  });
  const post = postWith(fetch);
  // `limit` is the option of every case that needs the request pipeline of Chapter 5.5
  // (the Allow header, the error shape, the request id, the failures of the path and
  // the body): the same timeout, and a skip when the app has no pipeline.
  const limit = features.pipeline === false
    ? { ...always, skip: "needs the request pipeline (Chapter 5.5)" }
    : always;

  async function api(t: TestContext, scenario?: Scenario): Promise<string> {
    const running = await start(scenario);
    t.after(() => running.close());
    return running.url;
  }

  test(`${name}: GET /health is 200 {"status":"ok"}`, always, async (t) => {
    const res = await fetch(`${await api(t)}/health`);
    assert.equal(res.status, 200);
    assert.ok(res.headers.get("content-type")?.startsWith("application/json"));
    assert.deepEqual(await res.json(), { status: "ok" });
    // Express adds this header unless it is switched off; the Part 04 server has none.
    assert.equal(res.headers.get("x-powered-by"), null);
  });

  test(`${name}: POST /orders is 201 with Location and { ref }`, always, async (t) => {
    const res = await post(await api(t), order("PO-1"));
    assert.equal(res.status, 201);
    assert.equal(res.headers.get("location"), "/orders/PO-1");
    assert.deepEqual(await res.json(), { ref: "PO-1" });
  });

  test(`${name}: POST then GET returns the stored order`, always, async (t) => {
    const url = await api(t);
    await post(url, order("PO-2"));
    const res = await fetch(`${url}/orders/PO-2`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("etag"), null); // Express adds one unless it is off
    const stored = (await res.json()) as { ref: string; currency: string };
    assert.equal(stored.ref, "PO-2");
    assert.equal(stored.currency, "EUR");
  });

  test(`${name}: an invalid order is 400 INVALID_ORDER`, always, async (t) => {
    const res = await post(await api(t), { ref: "PO-3" });
    assert.equal(res.status, 400);
    assert.equal(await codeOf(res), "INVALID_ORDER");
  });

  test(`${name}: an unknown ref is 404 NOT_FOUND`, always, async (t) => {
    const res = await fetch(`${await api(t)}/orders/PO-404`);
    assert.equal(res.status, 404);
    assert.equal(await codeOf(res), "NOT_FOUND");
  });

  test(`${name}: a ref with %2F round-trips`, always, async (t) => {
    const url = await api(t);
    const created = await post(url, order("A/B"));
    assert.equal(created.headers.get("location"), "/orders/A%2FB");
    const res = await fetch(`${url}/orders/A%2FB`);
    assert.equal(res.status, 200);
    assert.equal(((await res.json()) as { ref: string }).ref, "A/B");
  });

  test(`${name}: GET /orders/export is NDJSON of every order`, always, async (t) => {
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
    features.list ? ["DELETE", "/orders", "GET, POST"] : ["GET", "/orders", "POST"],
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

  test(`${name}: a body that is not JSON is 400 BAD_JSON`, limit, async (t) => {
    const headers = { "content-type": "application/json" };
    const url = `${await api(t)}/orders`;
    const res = await fetch(url, { method: "POST", headers, body: "{" });
    assert.equal(res.status, 400);
    assert.deepEqual(await res.json(), {
      error: { code: "BAD_JSON", message: "the body is not JSON" },
    });
  });

  test(`${name}: a body over the limit is 413 BODY_TOO_LARGE`, limit, async (t) => {
    const res = await post(await api(t, "small-limit"), order("PO-1")); // 64-byte limit
    assert.equal(res.status, 413);
    assert.ok(res.headers.get("content-type")?.startsWith("application/json"));
    assert.deepEqual(await res.json(), {
      error: { code: "BODY_TOO_LARGE", message: "body over 64 bytes" },
    });
  });

  // The header says 1000 bytes and no byte follows. A raw socket, since fetch would
  // not send a length it does not fill. The 5 s is a tolerance for a slow machine, not
  // a measurement: an answer at once passes, no answer at all fails.
  test(`${name}: a declared length over the limit is answered at once`, limit,
    async (t) => {
      const url = new URL(await api(t, "small-limit"));
      const socket = net.connect({ host: url.hostname, port: Number(url.port) });
      t.after(() => socket.destroy());
      socket.write("POST /orders HTTP/1.1\r\nhost: x\r\n"
        + "content-type: application/json\r\ncontent-length: 1000\r\n"
        + Object.entries(base).map(([k, v]) => `${k}: ${v}\r\n`).join("") + "\r\n");
      const [chunk] = await once(socket, "data", { signal: AbortSignal.timeout(5_000) });
      assert.match(String(chunk), /^HTTP\/1\.1 413 /);
    });

  test(`${name}: a bad %-escape in the path is 400 BAD_URL`, limit, async (t) => {
    const res = await fetch(`${await api(t)}/orders/%E0%A4%A`);
    assert.equal(res.status, 400);
    assert.equal(await codeOf(res), "BAD_URL");
  });

  test(`${name}: a failing store is 500 INTERNAL with no message`, limit, async (t) => {
    const res = await post(await api(t, "failing-put"), order("PO-1"));
    assert.equal(res.status, 500);
    assert.equal(await res.text(), '{"error":{"code":"INTERNAL"}}');
    assert.equal(res.headers.get("location"), null);
  });

  test(`${name}: a failing export ends the body, the server lives`, always, async (t) => {
    const url = await api(t, "failing-export");
    const res = await fetch(`${url}/orders/export`);
    assert.equal(res.status, 200); // the status line left before the failure
    const reader = res.body!.getReader();
    const first = await reader.read();
    assert.equal(new TextDecoder().decode(first.value), '{"ref":"PO-1"}\n');
    // The body never ends cleanly: a read after the first line rejects.
    await assert.rejects(async () => {
      for (;;) if ((await reader.read()).done) return;
    });
    assert.equal((await fetch(`${url}/health`)).status, 200);
  });

  if (features.list) {
    interface Page {
      items: { ref: string; currency: string }[];
      next?: string;
    }
    const page = async (res: Response): Promise<Page> => {
      assert.equal(res.status, 200);
      return (await res.json()) as Page;
    };
    const refs = (p: Page): string[] => p.items.map((o) => o.ref);

    test(`${name}: GET /orders pages in order, an update keeps its place`, always,
      async (t) => {
        const url = await api(t);
        for (const n of [1, 2, 3, 4, 5]) await post(url, order(`PO-${n}`));
        await post(url, { ...order("PO-2"), currency: "USD" });
        const one = await page(await fetch(`${url}/orders?limit=2`));
        assert.deepEqual(refs(one), ["PO-1", "PO-2"]);
        assert.equal(one.items[1]?.currency, "USD"); // the last line of PO-2 wins
        const two = await page(await fetch(`${url}/orders?limit=2&cursor=${one.next}`));
        assert.deepEqual(refs(two), ["PO-3", "PO-4"]);
        const three = await page(await fetch(`${url}/orders?limit=2&cursor=${two.next}`));
        assert.deepEqual(refs(three), ["PO-5"]);
        assert.equal(three.next, undefined); // the last page has no cursor
      });

    test(`${name}: a bad limit or cursor is 400 INVALID_QUERY`, always, async (t) => {
      const url = await api(t);
      const bad = ["limit=0", "limit=abc", "limit=0x10", "limit=1e2", "limit=101",
        "limit=1&limit=2", "cursor=%%%", "cursor=AAAA"];
      for (const query of bad) {
        const res = await fetch(`${url}/orders?${query}`);
        assert.equal(res.status, 400, query);
        assert.equal(await codeOf(res), "INVALID_QUERY", query);
      }
    });

    test(`${name}: a page has at most 20 orders by default`, always, async (t) => {
      const url = await api(t);
      for (let n = 1; n <= 21; n++) await post(url, order(`PO-${n}`));
      const first = await page(await fetch(`${url}/orders`));
      assert.equal(first.items.length, 20);
      assert.equal(typeof first.next, "string");
      const second = await page(await fetch(`${url}/orders?cursor=${first.next}`));
      assert.deepEqual(refs(second), ["PO-21"]);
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
