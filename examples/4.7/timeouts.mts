// file: examples/4.7/timeouts.mts
// The server's timers: printed defaults, a slow-headers and a slow-body client, and an
// idle keep-alive connection.
import { once } from "node:events";
import http from "node:http";
import net from "node:net";
import type { AddressInfo } from "node:net";
import { setTimeout as sleep } from "node:timers/promises";

const mode = process.argv[2] ?? "defaults";

async function rawRequest(port: number, bytes: string, waitMs: number) {
  const client = net.connect(port, "127.0.0.1");
  await once(client, "connect", { signal: AbortSignal.timeout(5000) });
  let reply = "";
  client.setEncoding("latin1");
  client.on("data", (chunk: string) => (reply += chunk));
  client.on("error", () => {});
  client.write(bytes);
  await Promise.race([once(client, "close"), sleep(waitMs, 0, { ref: false })]);
  const destroyed = client.destroyed;
  client.destroy();
  return { reply, closedByServer: destroyed };
}

if (mode === "defaults") {
  const s = http.createServer();
  console.log("headersTimeout", s.headersTimeout);
  console.log("requestTimeout", s.requestTimeout);
  console.log("keepAliveTimeout", s.keepAliveTimeout);
  console.log("keepAliveTimeoutBuffer", s.keepAliveTimeoutBuffer);
  console.log("timeout", s.timeout);
  // @types/node does not declare this property, so read it through a cast
  const interval = (s as unknown as { connectionsCheckingInterval: number });
  console.log("connectionsCheckingInterval", interval.connectionsCheckingInterval);
  const passed = http.createServer({ keepAliveTimeout: 65_000 });
  console.log("passed keepAliveTimeout", passed.keepAliveTimeout);
  for (const ms of [undefined, 2000]) {
    const server = http.createServer(ms ? { keepAliveTimeout: ms } : {}, (_q, r) => {
      r.end("ok");
    });
    server.listen(0, "127.0.0.1");
    await once(server, "listening", { signal: AbortSignal.timeout(5000) });
    const port = (server.address() as AddressInfo).port;
    const { reply } = await rawRequest(port, "GET / HTTP/1.1\r\nHost: x\r\n\r\n", 300);
    const header = /^keep-alive: (.*)$/im.exec(reply)?.[1];
    console.log("keepAliveTimeout", ms ?? "default", "-> Keep-Alive:", header);
    server.closeAllConnections();
    server.close();
  }
} else if (mode === "idle-keep-alive") {
  // An idle keep-alive connection is closed by keepAliveTimeout alone; the check
  // interval stays at its default of 30000 ms and is not waited for.
  const server = http.createServer(
    { keepAliveTimeout: 200, keepAliveTimeoutBuffer: 0 },
    (_req, res) => res.end("ok"),
  );
  server.listen(0, "127.0.0.1");
  await once(server, "listening", { signal: AbortSignal.timeout(5000) });
  const port = (server.address() as AddressInfo).port;
  const client = net.connect(port, "127.0.0.1");
  await once(client, "connect", { signal: AbortSignal.timeout(5000) });
  client.setEncoding("latin1");
  client.on("error", () => {});
  client.write("GET / HTTP/1.1\r\nHost: x\r\n\r\n");
  await once(client, "data", { signal: AbortSignal.timeout(5000) });
  const answered = performance.now();
  await Promise.race([once(client, "close"), sleep(5000, 0, { ref: false })]);
  const idleMs = performance.now() - answered;
  console.log(mode, "closed by the server", client.destroyed);
  console.log(mode, "idle for at least 150 ms:", idleMs >= 150);
  console.log(mode, "idle for less than 2000 ms:", idleMs < 2000);
  client.destroy();
  server.closeAllConnections();
  server.close();
} else {
  let calls = 0;
  const server = http.createServer(
    mode === "default-interval"
      ? { headersTimeout: 100 } // the check interval stays at its default
      : {
          headersTimeout: 200,
          requestTimeout: 400,
          keepAliveTimeout: 150,
          connectionsCheckingInterval: 50, // the default is 30000
        },
    async (req, res) => {
      calls++;
      try {
        for await (const _chunk of req) {
          // a body that stops after 2 bytes
        }
      } catch (err) {
        console.log("handler: for await threw", (err as NodeJS.ErrnoException).code);
      }
      console.log("handler: res.writableFinished", res.writableFinished);
      res.end("ok");
    },
  );
  server.listen(0, "127.0.0.1");
  await once(server, "listening", { signal: AbortSignal.timeout(5000) });
  const port = (server.address() as AddressInfo).port;
  const head = "POST / HTTP/1.1\r\nHost: x\r\n";
  const bytes = mode === "slow-body" ? head + "Content-Length: 10\r\n\r\nab" : head;
  const started = performance.now();
  const wait = mode === "default-interval" ? 40_000 : 3000;
  const { reply, closedByServer } = await rawRequest(port, bytes, wait);
  if (mode === "default-interval") {
    const late = performance.now() - started > 10_000;
    console.log(mode, "408 came after more than 10 s:", late);
  }
  await sleep(100);
  console.log(mode, "reply", JSON.stringify(reply));
  console.log(mode, "closed by the server", closedByServer);
  console.log(mode, "handler calls", calls);
  server.closeAllConnections();
  server.close();
}
