// file: acme-orders/server/test/load.test.mts
import assert from "node:assert/strict";
import { once } from "node:events";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { test } from "node:test";
import type { TestContext } from "node:test";
import { loadRun, percentile } from "../bin/load.mts";

const limit = { timeout: 30_000 };

test("percentile is the nearest rank; no samples is an error", () => {
  const ten = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  assert.equal(percentile(ten, 50), 5);
  assert.equal(percentile(ten, 90), 9);
  assert.equal(percentile(ten, 100), 10);
  assert.equal(percentile(ten, 0), 1);
  assert.equal(percentile([1, 2, 3, 4], 60), 3); // ceil(2.4): rounding would give 2
  assert.equal(percentile([42], 99), 42);
  // 24 samples: ceil(0.99 * 24) is 24, so p99 is the maximum (Section 4.1.8).
  const samples = Array.from({ length: 24 }, (_, i) => i + 1);
  assert.equal(percentile(samples, 99), 24);
  assert.equal(percentile(samples, 95), 23); // ceil(0.95 * 24)
  assert.equal(percentile(samples, 50), 12);
  // No samples is an error, not NaN: a run of zero requests has no percentile.
  assert.throws(() => percentile([], 50), RangeError);
});

test("a run makes every request and counts failures", limit, async (t: TestContext) => {
  let served = 0;
  let active = 0;
  let peak = 0; // the most requests in flight at once
  const server = http.createServer((req, res) => {
    served++;
    if (req.url === "/drop") return void req.socket.destroy();
    active++;
    peak = Math.max(peak, active);
    setTimeout(() => {
      active--;
      res.statusCode = req.url === "/bad" ? 500 : 200;
      res.end("ok");
    }, 5);
  });
  t.after(() => {
    server.closeAllConnections();
    server.close();
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const good = await loadRun(`${base}/`, { requests: 30, concurrency: 4 });
  assert.equal(served, 30);
  assert.equal(good.failed, 0);
  assert.equal(good.requests, 30);
  assert.ok(good.throughput > 0);
  assert.ok(peak >= 2 && peak <= 4, `peak ${peak}`); // four lanes, never more
  assert.equal(good.p50, Math.round(good.p50 * 10) / 10); // one decimal
  assert.ok(good.p50 <= good.p95 && good.p95 <= good.p99);
  const bad = await loadRun(`${base}/bad`, { requests: 5, concurrency: 2 });
  assert.equal(bad.failed, 5);
  assert.equal(served, 35);
  const dropped = await loadRun(`${base}/drop`, { requests: 3, concurrency: 1 });
  assert.equal(dropped.failed, 3); // a request that throws is a failure too
});
