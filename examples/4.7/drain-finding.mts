// file: examples/4.7/drain-finding.mts
// Exercise 6 (Section 4.7.16). Mode "sweeps": a response that ends after server.close()
// leaves its keep-alive connection open, and a second closeIdleConnections() closes it.
// Mode "head": the raw response head of such a response, and how long the socket lives.
import { once } from "node:events";
import http from "node:http";
import net from "node:net";
import type { AddressInfo } from "node:net";
import { setTimeout as sleep } from "node:timers/promises";

async function start(options: http.ServerOptions): Promise<[http.Server, number]> {
  const server = http.createServer(options, (_req, res) => {
    setTimeout(() => res.end("done"), 100); // keep-alive: the connection stays
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening", { signal: AbortSignal.timeout(5000) });
  return [server, (server.address() as AddressInfo).port];
}

async function sweeps(): Promise<void> {
  const [server, port] = await start({});
  const agent = new http.Agent({ keepAlive: true });
  const open = (): Promise<number> =>
    new Promise((resolve) => server.getConnections((_error, n) => resolve(n)));
  let closed = false;
  server.on("close", () => (closed = true));

  const answered = new Promise<void>((resolve, reject) => {
    const req = http.get({ host: "127.0.0.1", port, agent }, (res) => {
      res.resume().on("end", resolve);
    });
    req.on("error", reject);
  });
  await once(server, "connection", { signal: AbortSignal.timeout(5000) });
  await sleep(20); // the request has reached the handler
  server.close();
  server.closeIdleConnections(); // the connection is busy: nothing to close yet
  console.log("busy:", "open", await open(), "closed event", closed);
  await answered;
  await sleep(300); // well after the response ended (the handler waited 100 ms)
  console.log("response ended:", "open", await open(), "closed event", closed);
  server.closeIdleConnections();
  await sleep(100);
  console.log("second sweep:", "open", await open(), "closed event", closed);
  agent.destroy();
  server.closeAllConnections(); // nothing should be left: a safety net
}

async function head(): Promise<void> {
  // The socket should live keepAliveTimeout + keepAliveTimeoutBuffer = 1500 ms.
  const timers = { keepAliveTimeout: 1000, keepAliveTimeoutBuffer: 500 };
  const [server, port] = await start(timers);
  const client = net.connect(port, "127.0.0.1");
  await once(client, "connect", { signal: AbortSignal.timeout(5000) });
  let reply = "";
  client.setEncoding("latin1");
  client.on("data", (chunk: string) => (reply += chunk));
  client.on("error", () => {});
  client.write("GET / HTTP/1.1\r\nHost: x\r\n\r\n");
  await sleep(20); // the request has reached the handler
  server.close(); // the response is not finished: the connection is busy
  server.closeIdleConnections();
  const patience = { signal: AbortSignal.timeout(5000) };
  while (!reply.endsWith("done")) await once(client, "data", patience);
  const ended = performance.now();
  for (const line of reply.split("\r\n")) {
    if (/^(HTTP|Connection|Keep-Alive)/i.test(line)) console.log("head:", line);
  }
  await Promise.race([once(client, "close"), sleep(5000, 0, { ref: false })]);
  const waited = performance.now() - ended;
  console.log("closed by the server:", client.destroyed);
  console.log("socket lived 1400 ms or more after the response:", waited >= 1400);
  console.log("socket lived less than 4000 ms after the response:", waited < 4000);
  client.destroy();
  server.closeAllConnections();
}

if (process.argv[2] === "head") await head();
else await sweeps();
