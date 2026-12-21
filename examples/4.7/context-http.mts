// file: examples/4.7/context-http.mts
// Where does the request context survive inside a real http server? Two requests.
import { once } from "node:events";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { setTimeout as sleep } from "node:timers/promises";
import { bindContext, getContext, withContext } from "./request-context.mts";

const limit = () => AbortSignal.timeout(5000);
const rows = new Map<string, string[]>();
const seen = (id: string, where: string) =>
  rows.get(id)?.push(`${where.padEnd(16)} ${getContext()?.requestId ?? "none"}`);
const listen = async (server: http.Server) => {
  server.listen(0, "127.0.0.1");
  await once(server, "listening", { signal: limit() });
  return (server.address() as AddressInfo).port;
};

const other = http.createServer((_req, res) => res.end("ok"));
const otherPort = await listen(other);
let connectionSaw = "";
const edge = http.createServer((req, res) => {
  const id = String(req.headers["x-request-id"]);
  rows.set(id, []);
  withContext({ requestId: id, tenantId: "acme" }, async () => {
    seen(id, "handler");
    req.on("data", () => seen(id, "data"));
    req.on("end", () => seen(id, "end"));
    req.on("end", bindContext(() => seen(id, "end (bound)")));
    req.on("close", () => seen(id, "req close"));
    res.on("finish", () => seen(id, "res finish"));
    res.on("close", () => seen(id, "res close"));
    await sleep(20);
    seen(id, "after sleep");
    await fetch(`http://127.0.0.1:${otherPort}/`, { signal: limit() });
    seen(id, "after fetch");
    for await (const _chunk of req) seen(id, "for await");
    seen(id, "after for await");
    res.end("done");
  });
});
edge.on("connection", () => (connectionSaw = getContext()?.requestId ?? "none"));
const port = await listen(edge);

const agent = new http.Agent({ keepAlive: true });
const post = (id: string) =>
  new Promise<void>((resolve, reject) => {
    const req = http.request({ port, host: "127.0.0.1", method: "POST", agent,
      headers: { "x-request-id": id }, signal: limit() }, (res) => {
      res.resume().on("end", resolve);
    });
    req.on("error", reject);
    req.end("body");
  });
try {
  await Promise.all([post("A1"), post("B2")]);
  await sleep(100);
  console.log("server 'connection' event:", connectionSaw);
  for (const [id, lines] of rows) console.log(`--- request ${id}\n${lines.join("\n")}`);
} finally {
  agent.destroy();
  for (const server of [edge, other]) {
    server.closeAllConnections();
    server.close();
  }
}
