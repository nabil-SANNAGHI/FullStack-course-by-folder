// file: examples/5.4/lab-b-differences.mts
// Section 5.4.12: the table of Section 5.3.12 again, with the orders routes and Lab B's
// host settings. The same requests go to the Part 04 server (in this process, over a
// temporary store) and to the compiled `serve-nest` (a child process, by
// process.execPath, on a free port, ended by its pid). A row that says DIFF is a case
// that the shared suite skips for Nest (`pipeline: false`) until Chapter 5.5, or a route
// only Nest has.
// It reads the LIVE tree: run `npm run build:nest` in acme-orders first. It reproduces
// only at the Lab A tree of Section 5.4.12 (commit a9aa099 plus 5.4.12): the saved
// output is the record, and Section 5.5.12 prints the table again at the end of Lab B.
// Run from the repository root: node examples/5.4/lab-b-differences.mts
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import net from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { openTempStore } from "../../acme-orders/api-contract/store-fixture.mts";
import {
  createOrderServer,
  listen,
} from "../../acme-orders/server/src/http/http-server.mts";

const NEST_BIN = "acme-orders/api-nest/dist/api-nest/bin/serve-nest.mjs";

async function freePort(): Promise<number> {
  const probe = net.createServer();
  probe.listen(0, "127.0.0.1");
  await once(probe, "listening");
  const { port } = probe.address() as net.AddressInfo;
  probe.close();
  await once(probe, "close");
  return port;
}

// The status, then what tells the answer apart: the error code of a Part 04 body, the
// key names of any other JSON body, or the Allow header of a 405 or an OPTIONS.
async function cell(base: string, method: string, route: string): Promise<string> {
  const res = await fetch(`${base}${route}`, { method });
  const text = await res.text();
  const words = [String(res.status)];
  if (text !== "") {
    const body = JSON.parse(text) as Record<string, unknown>;
    const code = (body["error"] as { code?: string } | undefined)?.code;
    if (code !== "METHOD_NOT_ALLOWED") {
      words.push(code ?? `keys:${Object.keys(body).join(",")}`);
    }
  }
  const allow = res.headers.get("allow");
  if (allow !== null) words.push(`Allow ${allow}`);
  return words.join(" ");
}

const probes: [string, string][] = [
  ["GET", "/health"], ["HEAD", "/health"], ["POST", "/health"],
  ["GET", "/health/"], ["GET", "/HEALTH"], ["GET", "/nope"],
  ["GET", "/orders"], ["DELETE", "/orders"], ["GET", "/orders/"],
  ["POST", "/orders/PO-1"], ["POST", "/orders/export"],
];

async function headers(base: string): Promise<Record<string, string>> {
  const res = await fetch(`${base}/health`);
  await res.text();
  const etag = res.headers.get("etag");
  return {
    "x-powered-by": res.headers.get("x-powered-by") ?? "absent",
    etag: etag === null ? "absent" : etag.startsWith("W/") ? "weak" : "strong",
    "content-type": res.headers.get("content-type") ?? "absent",
  };
}

const fixture = await openTempStore();
const part04 = createOrderServer({ ...fixture.options, bodyLimit: 1000 });
const part04Port = await listen(part04);
const dir = await mkdtemp(path.join(tmpdir(), "lab-b-differences-"));
const port = await freePort();
const env = {
  PATH: process.env["PATH"] ?? "",
  API_TOKEN: "a-demo-token-of-20-chars",
  DATA_DIR: dir,
  PORT: String(port),
};
const child = spawn(process.execPath, [NEST_BIN], {
  env,
  stdio: ["ignore", "pipe", "inherit"],
});
const closed = once(child, "close");
let seen = "";
child.stdout.setEncoding("utf8");
child.stdout.on("data", (chunk: string) => void (seen += chunk));
try {
  for (let i = 0; i < 2_000 && !seen.includes('"listening"'); i++) await sleep(10);
  if (!seen.includes('"listening"')) throw new Error("serve-nest did not start");
  const a = `http://127.0.0.1:${part04Port}`;
  const b = `http://127.0.0.1:${port}`;
  console.log("request".padEnd(20), "Part 04 server".padEnd(22), "Nest");
  for (const [method, route] of probes) {
    const left = await cell(a, method, route);
    const right = await cell(b, method, route);
    const verdict = left === right ? "same" : "DIFF";
    const row = [`${method} ${route}`.padEnd(20), left.padEnd(22), right.padEnd(34)];
    console.log(...row, verdict);
  }
  const [h04, hNest] = [await headers(a), await headers(b)];
  console.log("headers of GET /health:");
  for (const name of Object.keys(h04)) {
    console.log(`  ${name.padEnd(13)} Part 04 ${h04[name]}`);
    console.log(`  ${"".padEnd(13)} Nest    ${hNest[name]}`);
  }
} finally {
  child.kill("SIGTERM");
  const timer = setTimeout(() => child.kill("SIGKILL"), 5_000);
  await closed;
  clearTimeout(timer);
  part04.closeAllConnections();
  part04.close();
  await fixture.dispose();
  await rm(dir, { recursive: true, force: true });
}
