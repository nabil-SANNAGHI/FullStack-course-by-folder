// file: examples/5.2/lab-a-differences.mts
// Section 5.2.11: the differences table again, the same script as Section 5.1.11's with
// three rows for the list added. This file sends requests the suite leaves out to both
// servers and prints the answers side by side.
// Run from the repository root: node examples/5.2/lab-a-differences.mts
// It reads the LIVE tree: its saved output is from the Lab A state of Chapter 5.2 (the
// commit that adds this file). Lab B (Section 5.2.12) moved the routes into feature
// folders and `/health` into its own router: this script still runs there, and Lab B
// saves a second output to compare (lab-b-differences-output.txt). At the Lab B tree it
// prints the same table as the saved Lab A output, so it reproduces at HEAD; the Lab A
// commit is 586876d.
import http from "node:http";
import type { Server } from "node:http";
import { openTempStore } from "../../acme-orders/api-contract/store-fixture.mts";
import { createExpressApp } from "../../acme-orders/api-express/src/app.mts";
import {
  createOrderServer,
  listen,
} from "../../acme-orders/server/src/http/http-server.mts";

interface Probe {
  readonly label: string;
  readonly method: string;
  readonly path: string;
  readonly headers?: Record<string, string>;
  readonly body?: string;
}

const json = { "content-type": "application/json" };
const sample = JSON.stringify({
  ref: "PO-1",
  tenantId: "t1",
  currency: "EUR",
  lines: [{ sku: "MUG", quantity: 1, unitPrice: "9.50" }],
});
const probes: Probe[] = [
  { label: "HEAD /orders/PO-1", method: "HEAD", path: "/orders/PO-1" },
  { label: "HEAD /health", method: "HEAD", path: "/health" },
  { label: "OPTIONS /orders", method: "OPTIONS", path: "/orders" },
  { label: "GET /orders/", method: "GET", path: "/orders/" },
  { label: "GET /ORDERS/PO-1", method: "GET", path: "/ORDERS/PO-1" },
  { label: "GET /nope", method: "GET", path: "/nope" },
  { label: "POST /orders, body {", method: "POST", path: "/orders", headers: json,
    body: "{" },
  { label: "POST /orders, empty body", method: "POST", path: "/orders", headers: json },
  { label: "POST /orders, 2000 bytes", method: "POST", path: "/orders", headers: json,
    body: JSON.stringify({ ref: "x".repeat(2000) }) },
  { label: "POST /orders, text/plain", method: "POST", path: "/orders",
    headers: { "content-type": "text/plain" }, body: sample },
  { label: "GET /orders/%E0%A4%A", method: "GET", path: "/orders/%E0%A4%A" },
  { label: "GET /health + x-request-id", method: "GET", path: "/health",
    headers: { "x-request-id": "r1" } },
  { label: "GET /orders", method: "GET", path: "/orders" },
  { label: "GET /orders?limit=0", method: "GET", path: "/orders?limit=0" },
  { label: "DELETE /orders", method: "DELETE", path: "/orders" },
];

// The status and what tells the body apart: the error code of a JSON body, "html" for a
// page that is not JSON (none now), `Allow ...` for a 405; "id r1" when the request id
// came back.
async function cell(base: string, probe: Probe): Promise<string> {
  const { method, path, headers, body } = probe;
  const res = await fetch(`${base}${path}`, { method, headers, body });
  const text = await res.text();
  const type = res.headers.get("content-type") ?? "";
  const words = [String(res.status)];
  if (type.startsWith("text/html")) words.push("html");
  else if (text !== "") {
    const code = (JSON.parse(text) as { error?: { code?: string } }).error?.code;
    if (code === "METHOD_NOT_ALLOWED") words.push(`Allow ${res.headers.get("allow")}`);
    else if (code !== undefined) words.push(code);
  } else if (res.headers.get("allow") !== null) {
    words.push(`Allow ${res.headers.get("allow")}`);
  }
  const id = res.headers.get("x-request-id");
  if (id !== null && headers?.["x-request-id"] !== undefined) words.push(`id ${id}`);
  return words.join(" ");
}

async function start(make: (o: Parameters<typeof createOrderServer>[0]) => Server) {
  const fixture = await openTempStore();
  const server = make({ ...fixture.options, bodyLimit: 1000 });
  const port = await listen(server);
  return {
    base: `http://127.0.0.1:${port}`,
    async close(): Promise<void> {
      server.closeAllConnections();
      server.close();
      await fixture.dispose();
    },
  };
}

const part04 = await start(createOrderServer);
const express = await start((o) => http.createServer(createExpressApp(o)));
try {
  for (const base of [part04.base, express.base]) {
    await fetch(`${base}/orders`, { method: "POST", headers: json, body: sample });
  }
  const health = async (base: string) => (await fetch(`${base}/health`)).headers
    .get("content-type");
  console.log(`content-type of GET /health: Part 04 "${await health(part04.base)}"`);
  console.log(`${" ".repeat(27)}Express "${await health(express.base)}"`);
  console.log("request".padEnd(30), "Part 04 server".padEnd(24), "Express app");
  for (const probe of probes) {
    const a = await cell(part04.base, probe);
    const b = await cell(express.base, probe);
    const verdict = a === b ? "same" : "DIFF";
    console.log(probe.label.padEnd(30), a.padEnd(24), b.padEnd(24), verdict);
  }
} finally {
  await part04.close();
  await express.close();
}
