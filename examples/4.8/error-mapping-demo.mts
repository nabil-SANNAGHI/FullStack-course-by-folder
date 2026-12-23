// file: examples/4.8/error-mapping-demo.mts
// The mapper over nine thrown values, then one server that answers and logs with it.
import { once } from "node:events";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { AppError, ValidationError } from "../../acme-orders/src/lib/errors.mts";
import { HttpError } from "../../acme-orders/server/src/http/body.mts";
import { mapError } from "./error-mapping.mts";
import { createLogger } from "./log.mts";

const mistake = (): unknown => {
  try { return new URL("http://"); } catch (e) { return e; } // a raw TypeError
};
const reset = Object.assign(new Error("read ECONNRESET"), { code: "ECONNRESET" });
const samples: [string, unknown][] = [
  ["ValidationError", new ValidationError("quantity below 1")],
  ["AppError SUPPLIER", new AppError("SUPPLIER_UNAVAILABLE", "10.0.0.7 refused")],
  ["AppError SAVE", new AppError("SAVE_FAILED", "disk full at /var/acme")],
  ["HttpError 413", new HttpError(413, "BODY_TOO_LARGE", "body over 10 bytes")],
  ["URIError", new URIError("URI malformed")],
  ["new URL TypeError", mistake()],
  ["TypeError", new TypeError("secret detail")],
  ["string", "out of stock"],
  ["ECONNRESET", reset],
];
for (const [name, thrown] of samples) {
  const m = mapError(thrown);
  const shown = m.message ?? "-";
  const flags = `${m.operational} ${m.clientGone}`;
  console.log(name.padEnd(18), m.status, m.code.padEnd(20), flags, shown);
}

const lines: string[] = [];
const clock = () => new Date("2026-12-21T02:10:00.000Z");
const log = createLogger({ sink: (line) => lines.push(line), clock });

const server = http.createServer(async (req, res) => {
  const requestId = String(req.headers["x-request-id"]);
  res.setHeader("x-request-id", requestId);
  try {
    if (req.url === "/bug") throw new TypeError("secret detail");
    if (req.url === "/supplier") {
      throw new AppError("SUPPLIER_UNAVAILABLE", "10.0.0.7");
    }
    if (req.url === "/invalid") throw new ValidationError("quantity below 1");
    if (req.url === "/slow") {
      await once(req.socket, "close", { signal: AbortSignal.timeout(5000) });
      throw reset; // a stand-in for the write error after the client left
    }
    res.end("ok");
  } catch (error) {
    const m = mapError(error);
    const fields = { requestId, code: m.code };
    if (m.clientGone) return void log.info("client left", fields);
    if (m.operational) log.warn("request failed", { ...fields, err: error });
    else log.error("request crashed", { ...fields, err: error });
    if (res.headersSent) return void res.destroy();
    const body = JSON.stringify({ error: { code: m.code, message: m.message } });
    res.writeHead(m.status, { "content-type": "application/json" }).end(body);
  }
});
server.listen(0, "127.0.0.1");
await once(server, "listening", { signal: AbortSignal.timeout(5000) });
const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

for (const [path, id] of [["/invalid", "r-1"], ["/supplier", "r-2"], ["/bug", "r-3"]]) {
  const res = await fetch(base + path, {
    headers: { "x-request-id": id! },
    signal: AbortSignal.timeout(5000),
  });
  console.log(path, res.status, res.headers.get("x-request-id"), await res.text());
}
const ctl = new AbortController();
const slow = { headers: { "x-request-id": "r-4" }, signal: ctl.signal };
fetch(`${base}/slow`, slow).catch(() => undefined);
await new Promise((r) => setTimeout(r, 100));
ctl.abort();
await new Promise((r) => setTimeout(r, 200)); // bounded wait for the server's log line
server.close();
server.closeAllConnections();
for (const line of lines) {
  const { time: _time, ...row } = JSON.parse(line) as Record<string, unknown>;
  console.log(JSON.stringify(row).replace(',"err"', ',\n  "err"')); // fold for print
}
