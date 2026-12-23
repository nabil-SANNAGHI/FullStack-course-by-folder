// file: acme-orders/server/test/drain.test.mts
import assert from "node:assert/strict";
import { once } from "node:events";
import http from "node:http";
import type { Server, ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { test } from "node:test";
import type { TestContext } from "node:test";
import { setTimeout as sleep } from "node:timers/promises";
import { drainServer } from "../src/http/drain.mts";
import type { Drainable } from "../src/http/drain.mts";

// Real servers on port 0. A hung wait fails its test after 30 s; the cleanup is in
// t.after(), which runs for a cancelled test too. The server's own keep-alive timer is
// long, so only the drain can close an idle socket in time.
const limit = { timeout: 30_000 };
const LONG = 25_000; // a drain deadline that no passing test reaches

async function serve(
  t: TestContext,
  handler: (res: ServerResponse) => void,
): Promise<{ server: Server; port: number; agent: http.Agent }> {
  const server = http.createServer({ keepAliveTimeout: 60_000 }, (_req, res) => {
    handler(res);
  });
  const agent = new http.Agent({ keepAlive: true });
  t.after(() => {
    agent.destroy();
    server.closeAllConnections();
    server.close();
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  return { server, port: (server.address() as AddressInfo).port, agent };
}

// What the client saw: "200 body", or "error CODE" when the connection was cut.
function get(port: number, agent: http.Agent): Promise<string> {
  return new Promise((resolve) => {
    const req = http.get({ host: "127.0.0.1", port, agent }, (res) => {
      let body = "";
      res.setEncoding("utf8");
      res.on("data", (chunk: string) => void (body += chunk));
      res.on("end", () => resolve(`${res.statusCode} ${body}`));
      res.on("error", (e: NodeJS.ErrnoException) => resolve(`error ${e.code}`));
    });
    req.on("error", (e: NodeJS.ErrnoException) => resolve(`error ${e.code}`));
  });
}

const pending = (p: Promise<unknown>): Promise<boolean> =>
  Promise.race([p.then(() => false), sleep(100).then(() => true)]);

test("an idle keep-alive socket closes at once", limit, async (t) => {
  const { server, port, agent } = await serve(t, (res) => void res.end("ok"));
  assert.equal(await get(port, agent), "200 ok"); // the socket stays open, idle
  const result = await drainServer(server, { timeoutMs: LONG });
  assert.deepEqual(result, { forced: false, openAtDeadline: 0 });
  assert.equal(server.listening, false);
  assert.deepEqual(await drainServer(server, { timeoutMs: LONG }), result);
  assert.match(await get(port, new http.Agent()), /^error ECONNREFUSED$/);
});

test("an in-flight request finishes, then it resolves", limit, async (t) => {
  let release = (): void => {};
  const entered = Promise.withResolvers<void>();
  const { server, port, agent } = await serve(t, (res) => {
    release = () => res.end("done");
    entered.resolve();
  });
  const client = get(port, agent);
  await entered.promise;
  const drain = drainServer(server, { timeoutMs: LONG });
  assert.equal(await pending(drain), true); // waiting for the request, not forcing
  release();
  assert.equal(await client, "200 done");
  // the socket falls idle after the answer: only the reaper can close it in time
  assert.deepEqual(await drain, { forced: false, openAtDeadline: 0 });
});

test("a stuck request is cut at the deadline: a reset", limit, async (t) => {
  const entered = Promise.withResolvers<void>();
  const { server, port, agent } = await serve(t, () => entered.resolve());
  const client = get(port, agent);
  await entered.promise;
  const result = await drainServer(server, { timeoutMs: 100 });
  assert.deepEqual(result, { forced: true, openAtDeadline: 1 });
  assert.equal(await client, "error ECONNRESET");
});

test("an aborted signal tears down a streaming export", limit, async (t) => {
  const { server, port, agent } = await serve(t, (res) => {
    res.writeHead(200, { "content-type": "application/x-ndjson" });
    const ticker = setInterval(() => res.write('{"ref":"PO-1"}\n'), 10);
    res.on("close", () => clearInterval(ticker)); // a destroyed response stops it
  });
  const first = Promise.withResolvers<void>();
  const end = Promise.withResolvers<string>();
  http.get({ host: "127.0.0.1", port, agent }, (res) => {
    res.once("data", () => first.resolve());
    res.on("error", () => {}); // the cut shows as 'close' with complete false
    res.on("close", () => end.resolve(res.complete ? "complete" : "cut"));
  });
  await first.promise;
  const stop = new AbortController();
  const drain = drainServer(server, { timeoutMs: LONG, signal: stop.signal });
  assert.equal(await pending(drain), true); // a stream never ends by itself
  stop.abort();
  assert.deepEqual(await drain, { forced: true, openAtDeadline: 1 });
  assert.equal(await end.promise, "cut");
});

test("a signal aborted before the call forces at once", limit, async (t) => {
  const entered = Promise.withResolvers<void>();
  const { server, port, agent } = await serve(t, () => entered.resolve());
  const client = get(port, agent);
  await entered.promise;
  const signal = AbortSignal.abort();
  const result = await drainServer(server, { timeoutMs: LONG, signal });
  assert.deepEqual(result, { forced: true, openAtDeadline: 1 });
  assert.equal(await client, "error ECONNRESET");
});

test("it forces once, however many deadlines pass", limit, async () => {
  const asked: string[] = [];
  let finish = (): void => {};
  const stub: Drainable = {
    close: (callback?: (error?: Error) => void) => {
      finish = () => callback?.(); // the connections end only when the test says so
      return stub as unknown as Server;
    },
    closeIdleConnections: () => {},
    closeAllConnections: () => void asked.push("cut"),
    getConnections: (callback) => {
      asked.push("count");
      callback(null, 3);
      return stub as unknown as Server;
    },
  };
  const stop = new AbortController();
  const drain = drainServer(stub, { timeoutMs: 20, signal: stop.signal });
  stop.abort(); // the signal and then the timer both ask to force
  await sleep(100);
  assert.deepEqual(asked, ["count", "cut"]);
  finish();
  assert.deepEqual(await drain, { forced: true, openAtDeadline: 3 });
});

test("an abort after the drain finished does nothing", limit, async () => {
  let cut = 0;
  const stub: Drainable = {
    close: (callback?: (error?: Error) => void) => {
      queueMicrotask(() => callback?.());
      return stub as unknown as Server;
    },
    closeIdleConnections: () => {},
    closeAllConnections: () => void (cut += 1),
    getConnections: (callback) => {
      callback(null, 0);
      return stub as unknown as Server;
    },
  };
  const stop = new AbortController();
  const result = await drainServer(stub, { timeoutMs: LONG, signal: stop.signal });
  assert.deepEqual(result, { forced: false, openAtDeadline: 0 });
  stop.abort(); // the listener must be gone: nobody is draining any more
  await sleep(10);
  assert.equal(cut, 0);
});

test("a close error other than not-running rejects", limit, async () => {
  const boom = Object.assign(new Error("boom"), { code: "EBOOM" });
  const stub: Drainable = {
    close: (callback?: (error?: Error) => void) => {
      queueMicrotask(() => callback?.(boom));
      return stub as unknown as Server;
    },
    closeIdleConnections: () => {},
    closeAllConnections: () => {},
    getConnections: (callback) => {
      callback(null, 0);
      return stub as unknown as Server;
    },
  };
  await assert.rejects(drainServer(stub, { timeoutMs: LONG }), boom);
});
