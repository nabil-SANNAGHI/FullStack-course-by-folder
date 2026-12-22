// file: examples/4.8/log-correlation.mts
// The logger adds the request id from the request context to each line (4.8.6).
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { setTimeout as sleep } from "node:timers/promises";
import { createLogger, type Fields } from "./log.mts";
import { bindContext, getContext, withContext } from "./request-context.mts";

const limit = () => AbortSignal.timeout(5000);
const lines: string[] = [];
const clock = () => new Date("2026-12-21T02:10:00.000Z");
const base = createLogger({ sink: (line) => lines.push(line), clock });
// The id is read per line from the context; no call site passes it, and a field of
// the same name cannot replace it.
const withId = (fields: Fields = {}): Fields => {
  const requestId = getContext()?.requestId;
  return requestId === undefined ? fields : { ...fields, requestId };
};
const log = {
  info: (msg: string, f?: Fields) => base.info(msg, withId(f)),
  warn: (msg: string, f?: Fields) => base.warn(msg, withId(f)),
};

const SAFE_ID = /^[\w.-]{1,64}$/; // the rule of Section 4.7.11
const server = http.createServer((req, res) => {
  const header = req.headers["x-request-id"];
  const requestId =
    typeof header === "string" && SAFE_ID.test(header) ? header : randomUUID();
  withContext({ requestId, tenantId: "acme" }, async () => {
    log.info("order received", { path: req.url });
    req.on("end", () => log.info("body end"));
    req.on("end", bindContext(() => log.info("body end (bound)")));
    res.on("close", () => log.info("access", { status: res.statusCode }));
    req.resume();
    await sleep(req.url === "/slow" ? 60 : 5);
    log.warn("stock low");
    res.end("ok");
  });
});
server.on("connection", () => log.info("connection"));

log.info("server starting");
server.listen(0, "127.0.0.1");
await once(server, "listening", { signal: limit() });
const { port } = server.address() as AddressInfo;
const post = async (path: string, id: string): Promise<void> => {
  const init = { method: "POST", body: "x", headers: { "x-request-id": id } };
  const url = `http://127.0.0.1:${port}${path}`;
  const res = await fetch(url, { ...init, signal: limit() });
  await res.text();
};
try {
  await Promise.all([post("/slow", "A1"), sleep(20).then(() => post("/fast", "B2")),
    sleep(40).then(() => post("/fast", "not safe!"))]);
  await sleep(50);
} finally {
  server.closeAllConnections();
  server.close();
}

// Print each line without `time` (fixed, so only width), a generated id as <uuid>.
for (const line of lines) {
  const { time: _time, ...row } = JSON.parse(line) as Fields;
  const uuid = /[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/;
  console.log(JSON.stringify(row).replace(uuid, "<uuid>"));
}
