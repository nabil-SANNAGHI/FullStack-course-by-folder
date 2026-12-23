// file: acme-orders/server/test/diag-server.test.mts
import assert from "node:assert/strict";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import type { AddressInfo } from "node:net";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import type { TestContext } from "node:test";
import { getHeapStatistics } from "node:v8";
import {
  createDiagServer,
  DIAG_HOST,
  sameToken,
  startDiagServer,
} from "../src/diag/diag-server.mts";
import type { DiagServerOptions } from "../src/diag/diag-server.mts";
import { createMemorySampler } from "../src/diag/memory-sampler.mts";
import type { MemorySample, Timer } from "../src/diag/memory-sampler.mts";
import { createSnapshotTrigger } from "../src/diag/snapshot-trigger.mts";
import { createLogger } from "../src/log/logger.mts";
import type { LoopReport } from "../src/loop-probe.mts";

// A hung wait fails its test after 30 s; the cleanup runs in t.after(), so a failed or
// cancelled test closes its server and removes its folder.
const limit = { timeout: 30_000 };
const TOKEN = "tok_fake1_abcdefghijklmnop";
const SAME_LENGTH = "tok_fake1_zzzzzzzzzzzzzzzz"; // as long as TOKEN, and wrong
const MB = 1_048_576;
const MINUTE = 60_000;
const LOOP: LoopReport = {
  windowMs: 1000,
  utilization: 0.25,
  samples: 99,
  delayMeanMs: 1.5,
  delayP99Ms: 7.5,
  delayMaxMs: 9.5,
};

interface Setup {
  readonly heap?: number; // what the trigger sees as heapUsed
  readonly failWrite?: boolean;
  readonly bufferLeak?: boolean; // the sampler's heapUsed stays flat, external climbs
}

async function start(t: TestContext, setup: Setup = {}) {
  const dir = mkdtempSync(path.join(os.tmpdir(), "diag-server-test-"));
  t.after(() => rmSync(dir, { recursive: true, force: true })); // even if start fails
  const lines: string[] = [];
  const calls = { writes: 0, loops: 0 };
  // A sampler whose heapUsed grows by 1,000 bytes a minute (or, with bufferLeak, whose
  // external does and heapUsed does not); tick() takes the next sample.
  let n = 0;
  let tick = (): void => {};
  const sampler = createMemorySampler({
    intervalMs: 60_000,
    capacity: 8,
    read: (): MemorySample => {
      n++;
      const leak = setup.bufferLeak === true;
      return {
        at: n * MINUTE,
        rss: 2,
        heapUsed: leak ? 1_000 : n * 1_000,
        heapTotal: 4,
        external: leak ? n * 1_000 : 5,
      };
    },
    setTimer: (fn): Timer => {
      tick = fn;
      return { unref: () => {}, cancel: () => {} };
    },
  });
  const trigger = createSnapshotTrigger({
    dir: path.join(dir, "snapshots"),
    maxFiles: 2,
    minIntervalMs: 60_000,
    maxHeapBytes: 100 * MB,
    heapUsed: () => setup.heap ?? MB,
    write: (file) => {
      if (setup.failWrite === true) throw new Error("disk full");
      calls.writes++;
      writeFileSync(file, "{}");
    },
  });
  const options: DiagServerOptions = {
    token: TOKEN,
    sampler,
    trigger,
    loop: { report: () => (calls.loops++, LOOP) },
    logger: createLogger({ sink: (line) => void lines.push(line) }),
  };
  const { server, port } = await startDiagServer(options, 0);
  t.after(() => {
    server.closeAllConnections();
    server.close();
  });
  // `extra` headers win, so a test can send another scheme or a request id of its own.
  const call = (
    route: string,
    method = "GET",
    token: string | null = TOKEN,
    extra: Record<string, string> = {},
  ) => {
    const bearer = token === null ? {} : { authorization: `Bearer ${token}` };
    return fetch(`http://127.0.0.1:${port}${route}`, {
      method,
      headers: { ...bearer, ...extra },
    });
  };
  return { call, calls, lines, server, dir, options, tick: () => tick() };
}

test("no route answers without the exact token, and nothing runs", limit, async (t) => {
  const { call, calls, lines, dir } = await start(t);
  const wrong = [null, "", SAME_LENGTH, TOKEN + "x", TOKEN.slice(0, -1)];
  for (const route of ["/debug/memory", "/debug/loop", "/nope"]) {
    for (const token of wrong) {
      const res = await call(route, "GET", token);
      assert.equal(res.status, 401, `${route} with ${token}`);
      assert.equal(res.headers.get("www-authenticate"), "Bearer");
    }
  }
  const digest = { authorization: `Digest ${TOKEN}` };
  const scheme = await call("/debug/loop", "GET", null, digest);
  assert.equal(scheme.status, 401); // the right token under another scheme
  assert.equal((await call("/debug/heapsnapshot", "POST", TOKEN + "x")).status, 401);
  assert.deepEqual([calls.loops, calls.writes], [0, 0]);
  assert.throws(() => readdirSync(path.join(dir, "snapshots")), { code: "ENOENT" });
  const text = lines.join("\n");
  for (const secret of [TOKEN, SAME_LENGTH]) {
    assert.ok(!text.includes(secret), "a token is in the log");
  }
  assert.equal(sameToken(TOKEN, TOKEN), true);
  assert.equal(sameToken("", TOKEN), false);
  const file = new URL("../src/diag/diag-server.mts", import.meta.url);
  assert.ok(readFileSync(file, "utf8").includes("timingSafeEqual("));
});

test("memory and loop answer JSON; others are refused", limit, async (t) => {
  const { call, lines, tick } = await start(t);
  const bearer = { authorization: `bearer ${TOKEN}` };
  const lower = await call("/debug/loop", "GET", null, bearer);
  assert.equal(lower.status, 200); // the scheme name is case-insensitive (RFC 9110)
  const first = await call("/debug/memory", "GET", TOKEN, { "x-request-id": "mine" });
  assert.equal(first.status, 200);
  assert.equal(first.headers.get("content-type"), "application/json");
  const one = (await first.json()) as Record<string, unknown>;
  const latest = { at: MINUTE, rss: 2, heapUsed: 1_000, heapTotal: 4, external: 5 };
  assert.deepEqual(one["latest"], latest);
  assert.deepEqual([one["samples"], one["growthBytesPerMinute"]], [1, 0]);
  assert.equal(one["heapSizeLimit"], getHeapStatistics().heap_size_limit);
  for (let i = 0; i < 3; i++) tick(); // four samples: too few for three windows
  const four = (await (await call("/debug/memory")).json()) as Record<string, unknown>;
  assert.deepEqual([four["samples"], four["floorRising"]], [4, false]);
  assert.deepEqual([one["externalRising"], four["externalRising"]], [false, false]);
  for (let i = 0; i < 2; i++) tick(); // six samples: three windows of two
  const six = (await (await call("/debug/memory")).json()) as Record<string, unknown>;
  assert.deepEqual([six["samples"], six["growthBytesPerMinute"]], [6, 1_000]);
  assert.deepEqual([one["floorRising"], six["floorRising"]], [false, true]);
  assert.equal(six["externalRising"], false); // external stayed at 5
  assert.deepEqual(await (await call("/debug/loop")).json(), LOOP);
  const post = await call("/debug/memory", "POST");
  assert.deepEqual([post.status, post.headers.get("allow")], [405, "GET"]);
  const get = await call("/debug/heapsnapshot");
  assert.deepEqual([get.status, get.headers.get("allow")], [405, "POST"]);
  assert.equal((await call("/debug/other?x=1")).status, 404);
  // One line per call, with the id the caller got back: never the caller's own.
  const logged = lines.map((line) => JSON.parse(line) as Record<string, unknown>);
  assert.equal(logged.length, 8);
  const routes = logged.map((line) => line["route"]);
  assert.deepEqual(routes, [
    "/debug/loop", "/debug/memory", "/debug/memory", "/debug/memory", "/debug/loop",
    "/debug/memory", "/debug/heapsnapshot", "other",
  ]);
  const keys = ["level", "method", "msg", "requestId", "route", "status", "time"];
  assert.deepEqual(Object.keys(logged[1] ?? {}).sort(), keys); // no other field
  const id = first.headers.get("x-request-id");
  assert.match(String(id), /^[0-9a-f-]{36}$/);
  assert.equal(logged[1]?.["requestId"], id);
  assert.deepEqual(
    [logged[1]?.["msg"], logged[1]?.["method"], logged[1]?.["status"]],
    ["diag access", "GET", 200],
  );
});

test("a flat heap, a climbing `external`: the two verdicts differ", limit, async (t) => {
  const { call, tick } = await start(t, { bufferLeak: true });
  for (let i = 0; i < 5; i++) tick(); // six samples: three windows of two
  const body = (await (await call("/debug/memory")).json()) as Record<string, unknown>;
  assert.equal(body["samples"], 6);
  assert.deepEqual([body["floorRising"], body["externalRising"]], [false, true]);
  assert.equal(body["growthBytesPerMinute"], 0); // growth reads heapUsed, which is flat
});

test("only the Authorization header carries a token", limit, async (t) => {
  const { call, calls, lines, dir } = await start(t);
  const query = `?token=${TOKEN}&access_token=${TOKEN}`;
  const other = {
    cookie: `token=${TOKEN}`,
    "x-api-key": TOKEN,
    "x-auth-token": TOKEN,
    "proxy-authorization": `Bearer ${TOKEN}`,
  };
  for (const [method, route] of [["GET", "/debug/memory"], ["GET", "/debug/loop"],
    ["POST", "/debug/heapsnapshot"]] as const) {
    const url = await call(route + query, method, null);
    assert.equal(url.status, 401, `${method} ${route} with the token in the URL`);
    const header = await call(route, method, null, other);
    assert.equal(header.status, 401, `${method} ${route} with the token elsewhere`);
  }
  // In the URL and in the header, the header decides: a wrong header wins over the URL.
  assert.equal((await call(`/debug/loop${query}`, "GET", SAME_LENGTH)).status, 401);
  assert.equal((await call(`/debug/loop${query}`)).status, 200); // right header, any URL
  assert.deepEqual([calls.loops, calls.writes], [1, 0]);
  assert.throws(() => readdirSync(path.join(dir, "snapshots")), { code: "ENOENT" });
  assert.ok(!lines.join("\n").includes(TOKEN), "a token is in the log");
});

test("an error is logged without the request's credentials", limit, async (t) => {
  const { call, lines } = await start(t, { failWrite: true });
  const failed = await call(`/debug/heapsnapshot?token=${TOKEN}`, "POST", TOKEN, {
    cookie: `token=${TOKEN}`,
  });
  assert.equal(failed.status, 500);
  const text = lines.join("\n");
  assert.match(text, /"msg":"diag failed"/); // the error path was taken and logged
  assert.match(text, /disk full/);
  assert.ok(!text.includes(TOKEN), "the token is in the log");
  assert.ok(!/bearer|authorization|cookie/i.test(text), "a credential header is logged");
});

test("no answer grants a browser origin any access (no CORS)", limit, async (t) => {
  const { call } = await start(t);
  const origin = { origin: "https://evil.example" };
  const preflight = { ...origin, "access-control-request-method": "POST" };
  const answers = [
    await call("/debug/memory", "GET", TOKEN, origin), // 200
    await call("/debug/memory", "GET", null, origin), // 401
    await call("/debug/memory", "POST", TOKEN, origin), // 405
    await call("/nope", "GET", TOKEN, origin), // 404
    await call("/debug/heapsnapshot", "OPTIONS", TOKEN, preflight), // a preflight
    await call("/debug/heapsnapshot", "OPTIONS", null, preflight), // and without a token
  ];
  assert.deepEqual(answers.map((r) => r.status), [200, 401, 405, 404, 405, 401]);
  for (const res of answers) {
    const names = [...res.headers.keys()].filter((n) => n.startsWith("access-control"));
    assert.deepEqual(names, [], `${res.status} carries ${names.join(", ")}`);
  }
});

test("a snapshot: 201, then 429 too soon; 503 on a big heap; 500", limit, async (t) => {
  const first = await start(t);
  const created = await first.call("/debug/heapsnapshot?name=../../evil", "POST");
  assert.equal(created.status, 201);
  const { file } = (await created.json()) as { file: string };
  assert.match(file, /^heap-\d+\.heapsnapshot$/); // a name, not a path, not the query
  const again = await first.call("/debug/heapsnapshot", "POST");
  assert.equal(again.status, 429);
  assert.deepEqual(await again.json(), { error: { code: "too-soon" } });
  assert.equal(first.calls.writes, 1);
  assert.deepEqual(readdirSync(path.join(first.dir, "snapshots")), [file]);

  const big = await start(t, { heap: 101 * MB });
  const refused = await big.call("/debug/heapsnapshot", "POST");
  assert.equal(refused.status, 503);
  assert.deepEqual(await refused.json(), { error: { code: "heap-too-large" } });
  assert.equal(big.calls.writes, 0);

  const broken = await start(t, { failWrite: true });
  const failed = await broken.call("/debug/heapsnapshot", "POST");
  assert.equal(failed.status, 500);
  assert.deepEqual(await failed.json(), { error: { code: "INTERNAL" } }); // no cause
  const logs = broken.lines.map((l) => JSON.parse(l) as Record<string, unknown>);
  assert.deepEqual(logs.map((l) => l["msg"]), ["diag failed", "diag access"]);
  assert.equal((await broken.call("/debug/loop")).status, 200); // still serving
});

test("loopback only, and an empty token is refused", limit, async (t) => {
  const { server, options } = await start(t);
  assert.throws(() => createDiagServer({ ...options, token: "" }), TypeError);
  const address = server.address() as AddressInfo;
  assert.equal(DIAG_HOST, "127.0.0.1");
  assert.equal(address.address, "127.0.0.1");
  assert.equal(address.family, "IPv4");
});
