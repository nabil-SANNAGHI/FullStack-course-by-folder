// file: examples/4.7/keepalive.mts
// Connections a counting server sees for five requests, and an agent's queue.
import { once } from "node:events";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { setTimeout as sleep } from "node:timers/promises";

const server = http.createServer((_req, res) => {
  res.end("ok");
});
let connections = 0;
server.on("connection", () => connections++);
server.listen(0, "127.0.0.1");
await once(server, "listening", { signal: AbortSignal.timeout(5000) });
const port = (server.address() as AddressInfo).port;

function get(agent: http.Agent | false | undefined) {
  return new Promise<boolean>((resolve, reject) => {
    const req = http.get({ port, host: "127.0.0.1", agent }, (res) => {
      res.resume();
      res.on("end", () => resolve(req.reusedSocket));
    });
    req.on("error", reject);
    req.setTimeout(3000, () => req.destroy(new Error("client timeout")));
  });
}

// each pool holds arrays keyed by "host:port:": add the arrays up, not the keys
const count = (pool: NodeJS.ReadOnlyDict<unknown[]>) =>
  Object.values(pool).reduce((n, list) => n + (list?.length ?? 0), 0);

const agents: [string, http.Agent | false | undefined][] = [
  ["global agent", undefined],
  ["keepAlive: false", new http.Agent({ keepAlive: false })],
  ["agent: false", false],
  ["own keepAlive, maxSockets 2", new http.Agent({ keepAlive: true, maxSockets: 2 })],
];
for (const [name, agent] of agents) {
  connections = 0;
  const reused: boolean[] = [];
  for (let i = 0; i < 5; i++) reused.push(await get(agent));
  const label = name.padEnd(28);
  console.log(label, "requests 5 connections", connections, "reused", reused.join());
  if (agent) agent.destroy();
}

http.globalAgent.destroy(); // its idle socket would be counted below
const pool = new http.Agent({ keepAlive: true, maxSockets: 2 });
connections = 0;
const ten = Array.from({ length: 10 }, () => get(pool));
console.log("issued 10: queued", count(pool.requests), "in use", count(pool.sockets));
await Promise.all(ten);
console.log("done: connections", connections, "free", count(pool.freeSockets));
const open = () => new Promise<number>((r) => server.getConnections((_e, n) => r(n)));
console.log("server sees open connections", await open());
pool.destroy();
for (let i = 0; i < 50 && (await open()) > 0; i++) await sleep(20);
console.log("after destroy: server sees", await open(), "free", count(pool.freeSockets));
server.closeAllConnections();
server.close();
