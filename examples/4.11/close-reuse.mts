// file: examples/4.11/close-reuse.mts
// Section 4.11.3: why a draining server answers `Connection: close`. A client with a
// kept-alive agent has request /a in flight when close() is called; then it sends /b.
// Without the header /b rides the old socket and is answered by a "closed" server; with
// the header on /a's response the client drops the socket and /b needs a new
// connection, which a closed listener refuses.
import http from "node:http";
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import { setTimeout as sleep } from "node:timers/promises";

async function run(label: string, closeHeader: boolean): Promise<void> {
  let draining = false;
  let closed = false;
  const server = http.createServer((req, res) => {
    setTimeout(() => {
      if (draining && closeHeader) res.setHeader("connection", "close");
      res.end(`answered ${req.url}`);
    }, 100);
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const { port } = server.address() as AddressInfo;
  const agent = new http.Agent({ keepAlive: true, maxSockets: 1 });
  const get = (path: string): Promise<string> => new Promise((resolve) => {
    http.get({ host: "127.0.0.1", port, path, agent }, (res) => {
      let body = "";
      res.setEncoding("utf8");
      res.on("data", (chunk: string) => { body += chunk; });
      res.on("end", () => resolve(body));
    }).on("error", (error) => resolve(`error ${(error as NodeJS.ErrnoException).code}`));
  });
  const first = get("/a");
  await sleep(30); // /a is in flight on the socket
  draining = true;
  server.close(() => { closed = true; });
  console.log(`${label}: /a ${await first}`);
  console.log(`${label}: /b ${await get("/b")}`);
  await sleep(50);
  console.log(`${label}: close callback ran: ${closed}`);
  agent.destroy();
  server.closeAllConnections();
}

await run("no header", false);
await run("Connection: close", true);
