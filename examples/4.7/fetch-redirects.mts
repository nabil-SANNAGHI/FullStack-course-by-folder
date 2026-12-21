// file: examples/4.7/fetch-redirects.mts
// What the server sees after a redirect, for each status and fetch option.
import { once } from "node:events";
import http from "node:http";
import type { AddressInfo } from "node:net";

const seen: string[] = [];
let port = 0;
const server = http.createServer((req, res) => {
  const [path] = (req.url ?? "").split("?");
  seen.push(`${req.method} ${path} auth=${req.headers.authorization ? "yes" : "no"}`);
  const to = (status: number, location: string) => {
    res.writeHead(status, { location });
    res.end();
  };
  if (path === "/301") to(301, "/new");
  else if (path === "/303") to(303, "/new");
  else if (path === "/307") to(307, "/new");
  else if (path === "/cross") to(302, `http://localhost:${port}/new`);
  else if (path === "/loop") to(302, "/loop");
  else res.end("new");
});
server.listen(0, "127.0.0.1");
await once(server, "listening", { signal: AbortSignal.timeout(5000) });
port = (server.address() as AddressInfo).port;
const base = `http://127.0.0.1:${port}`;

async function run(label: string, path: string, init: RequestInit = {}) {
  seen.length = 0;
  let outcome = "";
  try {
    const res = await fetch(base + path, { ...init, signal: AbortSignal.timeout(5000) });
    await res.body?.cancel();
    outcome = `status ${res.status}`;
    if (init.redirect === "manual") {
      outcome += ` type ${res.type} location ${res.headers.get("location")}`;
    }
  } catch (err) {
    const e = err as Error & { cause?: Error };
    outcome = `${e.name}: ${e.message} <- ${e.cause?.message}`;
  }
  const log = seen.length > 3 ? `${seen.length} requests` : seen.join("; ");
  console.log(label.padEnd(13), log, "|", outcome);
}

const post = { method: "POST", body: "x" };
await run("301 GET", "/301");
await run("301 POST", "/301", post);
await run("303 POST", "/303", post);
await run("307 POST", "/307", post);
await run("manual", "/301", { redirect: "manual" });
await run("error", "/301", { redirect: "error" });
await run("loop", "/loop");
const headers = { authorization: "Bearer secret" };
await run("same origin", "/301", { headers });
await run("cross origin", "/cross", { headers });
server.closeAllConnections();
server.close();
