// file: examples/4.7/channels.mts
// Which built-in http diagnostics channels fire for http.get and for fetch?
import diagnostics_channel from "node:diagnostics_channel";
import { once } from "node:events";
import http from "node:http";
import type { AddressInfo } from "node:net";

const limit = () => AbortSignal.timeout(5000);
const names = ["http.client.request.start", "http.client.response.finish",
  "http.server.request.start", "http.server.response.finish"];
let seen: string[] = [];
for (const name of names) {
  diagnostics_channel.subscribe(name, () => seen.push(name));
}
const server = http.createServer((_req, res) => res.end("ok"));
server.listen(0, "127.0.0.1");
await once(server, "listening", { signal: limit() });
const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/`;
try {
  await new Promise<void>((resolve, reject) => {
    http.get(url, { agent: false, signal: limit() }, (res) => {
      res.resume().on("end", resolve);
    }).on("error", reject);
  });
  console.log("http.get:\n ", seen.join("\n  "));
  seen = [];
  await (await fetch(url, { signal: limit() })).text();
  console.log("fetch:\n ", seen.join("\n  "));
} finally {
  server.closeAllConnections();
  server.close();
}
