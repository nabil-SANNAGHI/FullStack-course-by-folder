// file: examples/4.8/redact.mts
// Redaction by key (deny-list) and by allow-list over the 4.8.5 prototype logger.
import { once } from "node:events";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { createLogger, serializeError, type Fields } from "./log.mts";

const DENY = /authorization|cookie|password|secret|token|api[-_]?key/i;
const MARK = "[redacted]";

// Copies `value`; a denied key keeps its name and loses its value, at any depth.
export function redact(value: unknown, depth = 6, seen = new WeakSet<object>()): unknown {
  if (Error.isError(value)) return redact(serializeError(value), depth, seen);
  if (typeof value !== "object" || value === null) return value;
  if (seen.has(value)) return "[circular]";
  if (depth === 0) return "[depth]";
  seen.add(value);
  if (Array.isArray(value)) return value.map((v) => redact(v, depth - 1, seen));
  const out: Fields = {};
  for (const [key, v] of Object.entries(value)) {
    out[key] = DENY.test(key) ? MARK : redact(v, depth - 1, seen);
  }
  return out;
}

// The allow-list: only named keys survive, so a new field is dropped.
const ALLOW = ["orderId", "status"];
const pick = (f: Fields): Fields =>
  Object.fromEntries(ALLOW.filter((k) => k in f).map((k) => [k, f[k]]));

const clock = () => new Date("2026-12-21T02:10:00.000Z");
let port = 0;
const show = (line: string): void => {
  const { time: _time, level: _level, ...row } = JSON.parse(line) as Fields;
  const text = JSON.stringify(row, null, 1).replaceAll(String(port), "<port>");
  console.log(text.replace(": http", ":\n   http")); // fold one long message
};
const log = createLogger({ sink: show, clock });
const out = (msg: string, fields: Fields): void =>
  log.info(msg, redact(fields) as Fields);

const loop: Fields = { orderId: "o-17" };
loop.self = loop;
out("nested", {
  headers: { Authorization: "Bearer hunter2", "X-API-Key": "hunter2", accept: "*/*" },
  items: [{ sku: "A1", token: "hunter2" }, { sku: "B2", Password: "hunter2" }],
  loop,
});

// A refused connection: what does the error carry?
const probe = http.createServer();
probe.listen(0, "127.0.0.1");
await once(probe, "listening", { signal: AbortSignal.timeout(5000) });
port = (probe.address() as AddressInfo).port;
probe.close();
const attempt = async (url: string): Promise<unknown> => {
  try {
    await fetch(url, { signal: AbortSignal.timeout(5000) });
  } catch (error) {
    return error;
  }
  return undefined;
};
out("refused", { err: await attempt(`http://127.0.0.1:${port}/pay?token=hunter2`) });
out("creds", { err: await attempt(`http://user:hunter2@127.0.0.1:${port}/`) });

// What the key pattern does not see.
const dbUrl = "postgres://acme:hunter2@db/acme";
out("misses", { note: "hunter2", url: `${dbUrl}?sslmode=off`, x: "hunter2" });
log.info("calling with hunter2", {});
const fields = { orderId: "o-17", status: "paid", x: "hunter2" };
out("deny-list", fields);
log.info("allow-list", pick(fields));

// By value shape: three patterns against five spellings of the same secret.
const shapes = [/Bearer\s+\S+/, /tok_[a-z0-9]+/, /password=\S+/];
const b64 = Buffer.from("hunter2").toString("base64");
const spellings = ["Bearer hunter2", "hunter2", b64, "pass word: hunter2"];
spellings.push("h-u-n-t-e-r-2");
for (const s of spellings) console.log(s.padEnd(20), shapes.some((re) => re.test(s)));
