// file: examples/5.10/lab-a-demo.mjs
// Lab A's demo (Section 5.10.11): the compiled entry point (`npm run build:nest`,
// api-nest/dist/api-nest/bin/serve-nest.mjs) runs as a child on the reserved port 3745,
// with LOG_LEVEL=debug. The demo reads the child's log rows, asks the two probes and the
// details route, sends SIGTERM to the pid `spawn` returned and prints what the rows and the
// exit code say. No port, pid, time or duration is printed; nothing waits on a clock: the
// demo reads rows until `listening`, and after the signal until the child exits.
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createInterface } from "node:readline";

const root = path.resolve(import.meta.dirname, "../../acme-orders");
const dir = mkdtempSync(path.join(tmpdir(), "lab-a-demo-"));
const PORT = 3745;
const base = `http://127.0.0.1:${PORT}`;
const STAFF = { authorization: "Bearer tok-ana" };
const env = {
  PATH: process.env.PATH ?? "", API_TOKEN: "a-demo-token-of-20-chars", PORT: String(PORT),
  DATA_DIR: dir, LOG_LEVEL: "debug", READINESS_GRACE_MS: "0", SHUTDOWN_TIMEOUT_MS: "5000",
};
const child = spawn(process.execPath, [
  path.join(root, "api-nest/dist/api-nest/bin/serve-nest.mjs"),
], { env, stdio: ["ignore", "pipe", "inherit"] });
const exited = new Promise((resolve) => child.once("exit", (code, signal) =>
  resolve(`exit code ${code}, signal ${signal}`)));
const rows = [];
const reader = createInterface({ input: child.stdout });
const closed = new Promise((resolve) => reader.once("close", resolve)); // rows all read
const listening = new Promise((resolve) => reader.on("line", (line) => {
  const row = JSON.parse(line);
  rows.push(row);
  if (row.msg === "listening") resolve(undefined);
}));
const show = (label, value) => console.log(`  ${label.padEnd(28)}${value}`);
const get = async (route, headers = {}) => {
  const res = await fetch(`${base}${route}`, { headers: { connection: "close", ...headers } });
  return { status: res.status, body: await res.json() };
};
const count = (list) => list.reduce((o, k) => ({ ...o, [k]: (o[k] ?? 0) + 1 }), {});

try {
  await listening;
  const nest = rows.filter((r) => typeof r.context === "string");
  console.log("== the boot, at LOG_LEVEL=debug");
  show("first row", `${nest[0].level} ${nest[0].context}: ${nest[0].msg}`);
  const by = count(nest.map((r) => r.context));
  for (const [context, n] of Object.entries(by)) show(`  ${context}`, `${n} row(s)`);
  const debug = nest.filter((r) => r.level === "debug").length;
  show("Nest rows that are debug", `${debug} of ${nest.length}`);
  const ready = rows.find((r) => r.msg === "api-nest ready");
  show("ready row has sinceStartMs", String(typeof ready?.sinceStartMs === "number"));
  show("last row before listening", rows.at(-1).msg);
  console.log("== the three routes");
  show("GET /livez", String((await get("/livez")).status));
  show("GET /readyz", String((await get("/readyz")).status));
  const details = await get("/health/details", STAFF);
  show("GET /health/details", `${details.status}`);
  show("  its details", JSON.stringify(details.body.details));
  show("  without a token", String((await get("/health/details")).status));
  console.log("== SIGTERM");
  child.kill("SIGTERM");
  show("the process ended", await exited);
  await closed;
  const steps = rows.flatMap((r) => r.msg === "shutdown step" ? [r.step]
    : r.msg === "api-nest stopped" ? [`(hooks, signal ${r.signal})`] : []);
  show("the stop, in order", steps.join(", "));
  const after = rows.slice(rows.findIndex((r) => r.msg === "shutdown started"));
  show("rows after the signal", String(after.length));
  for (const r of after) show("", r.step === undefined ? r.msg : `${r.msg} [${r.step}]`);
} finally {
  if (child.exitCode === null) child.kill("SIGKILL");
  rmSync(dir, { recursive: true, force: true });
}
