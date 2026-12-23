// file: examples/4.11/probe-states.mts
// A plain server in three phases (starting, ready, draining) and what each probe route
// answers in each. No Acme import; port 0, so the port is never printed.
import http from "node:http";
import type { AddressInfo } from "node:net";

type State = "starting" | "ready" | "draining";
let state: State = "starting";

const server = http.createServer((req, res) => {
  let status = 404;
  let body: object = { status: "not found" };
  if (req.url === "/livez") {
    status = 200; // the answer itself is the test: no dependency is asked
    body = { status: "ok" };
  } else if (req.url === "/startupz") {
    status = state === "starting" ? 503 : 200;
    body = { status: status === 200 ? "ok" : "starting" };
  } else if (req.url === "/readyz") {
    status = state === "ready" ? 200 : 503;
    body = status === 200
      ? { status: "ok" }
      : { status: "unavailable", reasons: [state] };
  }
  if (state === "draining") res.setHeader("Connection", "close");
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(body));
});
server.listen(0, "127.0.0.1", async () => {
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  for (const phase of ["starting", "ready", "draining"] as const) {
    state = phase;
    console.log(phase);
    for (const path of ["/livez", "/readyz", "/startupz"]) {
      const res = await fetch(base + path, { signal: AbortSignal.timeout(2000) });
      const text = await res.text();
      const connection = res.headers.get("connection") ?? "-";
      console.log(`  GET ${path} -> ${res.status} ${connection} ${text}`);
    }
  }
  server.closeAllConnections();
  server.close();
});
