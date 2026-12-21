// file: examples/4.7/enter-with.mts
// Does a context set in one request's handler reach the next request on that socket?
import { AsyncLocalStorage } from "node:async_hooks";
import { once } from "node:events";
import http from "node:http";
import type { AddressInfo, Socket } from "node:net";

const limit = () => AbortSignal.timeout(5000);
const als = new AsyncLocalStorage<string>();
console.log("node flags:", process.execArgv.join(" ") || "(none)");

async function trial(mode: "enterWith" | "run") {
  const sockets = new Set<Socket>();
  let count = 0;
  const reply = (res: http.ServerResponse) => res.end(als.getStore() ?? "none");
  const server = http.createServer((req, res) => {
    sockets.add(req.socket);
    count += 1;
    if (count > 1) return reply(res);
    if (mode === "run") return als.run("E1", reply, res);
    als.enterWith("E1");
    reply(res);
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening", { signal: limit() });
  const port = (server.address() as AddressInfo).port;
  const agent = new http.Agent({ keepAlive: true, maxSockets: 1 });
  const get = () =>
    new Promise<string>((resolve, reject) => {
      http.get({ port, host: "127.0.0.1", agent, signal: limit() }, (res) => {
        let body = "";
        res.setEncoding("utf8").on("data", (c: string) => (body += c));
        res.on("end", () => resolve(body));
      }).on("error", reject);
    });
  try {
    const saw = [await get(), await get(), await get()];
    console.log(`${mode.padEnd(9)} requests saw: ${saw.join(" ")}`
      + ` | sockets used: ${sockets.size}`);
  } finally {
    agent.destroy();
    server.closeAllConnections();
    server.close();
  }
}
await trial("enterWith");
await trial("run");
