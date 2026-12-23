// file: examples/4.8/request-throw.mts
// Which failures inside a request reach the process handler? A throw in the awaited
// route is caught by the request's own .catch; a throw in a timer it started is not.
import { once } from "node:events";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { setTimeout as sleep } from "node:timers/promises";

process.on("uncaughtException", (error, origin) => {
  console.log("process handler saw:", origin, "|", error.message);
});

async function route(path: string): Promise<void> {
  if (path === "/timer") setTimeout(() => { throw new Error("late throw"); }, 5);
  else throw new Error("throw in the awaited route");
}

const server = http.createServer((req, res) => {
  route(req.url ?? "/").then(() => res.end("ok"), (error: Error) => {
    console.log("route .catch saw:", error.message);
    res.writeHead(500).end();
  });
});
server.listen(0, "127.0.0.1");
await once(server, "listening");
const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
for (const path of ["/awaited", "/timer"]) {
  console.log(path, "->", (await fetch(base + path)).status);
}
await sleep(50); // let the timer fire
server.closeAllConnections();
server.close();
