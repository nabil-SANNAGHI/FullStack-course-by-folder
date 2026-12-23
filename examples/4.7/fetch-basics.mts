// file: examples/4.7/fetch-basics.mts
// fetch: a 404, a body read twice, a timeout, a network fault and the channels.
import diagnostics_channel from "node:diagnostics_channel";
import { once } from "node:events";
import http from "node:http";
import type { AddressInfo } from "node:net";

const server = http.createServer((req, res) => {
  if (req.url === "/hang") return; // never answers
  if (req.url === "/missing") {
    res.writeHead(404, { "content-type": "application/json" });
    res.end(JSON.stringify({ error: "no such order" }));
  } else res.end("ok");
});
server.listen(0, "127.0.0.1");
await once(server, "listening", { signal: AbortSignal.timeout(5000) });
const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
const limit = () => AbortSignal.timeout(5000);
type Failure = Error & { cause?: Error & { code?: string } };
const show = (label: string, err: unknown) => {
  const e = err as Failure;
  const cause = e.cause ? `${e.cause.name} ${e.cause.code ?? e.cause.message}` : "none";
  console.log(label.padEnd(14), `${e.name}: ${e.message}`, "| cause:", cause);
};

const missing = await fetch(`${base}/missing`, { signal: limit() });
console.log("404:", missing.status, "ok", missing.ok, await missing.json());

const twice = await fetch(base, { signal: limit() });
await twice.text();
await twice.text().catch((err: Error) => show("read twice", err));
console.log("bodyUsed", twice.bodyUsed);
const cloned = (await fetch(base, { signal: limit() })).clone();
console.log("clone:", await cloned.text(), "| body:", cloned.body?.constructor.name);

await fetch(`${base}/hang`, { signal: AbortSignal.timeout(100) }).catch((err) =>
  show("timeout 100ms", err),
);
const reason = new Error("user left");
const controller = new AbortController();
const pending = fetch(`${base}/hang`, { signal: controller.signal });
controller.abort(reason);
await pending.catch((err) => console.log("abort(reason) is it:", err === reason));
const spare = http.createServer().listen(0, "127.0.0.1");
await once(spare, "listening", { signal: limit() });
const closedPort = (spare.address() as AddressInfo).port;
spare.close();
await once(spare, "close", { signal: limit() });
await fetch(`http://127.0.0.1:${closedPort}/`, { signal: limit() }).catch((err) =>
  show("closed port", err),
);
await fetch("nope").catch((err) => show("bad url", err));

let seen = 0;
diagnostics_channel.subscribe("http.client.request.start", () => seen++);
const viaFetch = await fetch(base, { signal: limit() });
await viaFetch.text();
console.log("channel events after fetch:", seen);
await new Promise<void>((resolve, reject) => {
  http.get(base, { agent: false }, (res) => res.resume().on("end", resolve))
    .on("error", reject);
});
console.log("channel events after http.get:", seen);
server.closeAllConnections();
server.close();
