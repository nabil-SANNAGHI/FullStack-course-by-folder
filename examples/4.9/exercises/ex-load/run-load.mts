// file: examples/4.9/exercises/ex-load/run-load.mts
// Given, not to edit. Usage: node run-load.mts <load-run.mts path> <base url>.
// Calls percentile and loadRun from the given file and prints ONE line, PASS or FAIL.
import http from "node:http";
import net from "node:net";
import type { AddressInfo } from "node:net";
import { pathToFileURL } from "node:url";

const [file = "", base = ""] = process.argv.slice(2);
const mod = (await import(pathToFileURL(file).href)) as typeof import("./load-run.mts");
setTimeout(() => {
  console.log("FAIL: timed out after 40 s");
  process.exit(1);
}, 40_000).unref();

const problems: string[] = [];
let total = 0;
const expect = (name: string, pass: boolean): void => {
  total++;
  if (!pass) problems.push(name);
};

// A port that was free a moment ago: bind port 0, read it, close.
async function freePort(): Promise<number> {
  const server = net.createServer();
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address() as AddressInfo;
  await new Promise((resolve) => server.close(resolve));
  return port;
}

const hundred = Array.from({ length: 100 }, (_, i) => i + 1);
const nearest = [1, 50, 95, 99, 100].map((p) => mod.percentile(hundred, p));
expect("percentile of 1..100 at 1, 50, 95, 99, 100", nearest.join() === "1,50,95,99,100");
expect("percentile rounds the rank up: 50 of 1..3, 90 of 1..5, 0 of 1..100",
  mod.percentile([1, 2, 3], 50) === 2 && mod.percentile([1, 2, 3, 4, 5], 90) === 5 &&
  mod.percentile(hundred, 0) === 1);
expect("percentile of one sample", mod.percentile([7], 99) === 7);
expect("percentile of nothing throws RangeError", (() => {
  try {
    mod.percentile([], 50);
    return false;
  } catch (error) {
    return error instanceof RangeError;
  }
})());

const pids = new Set<string>();
for (let i = 0; i < 12; i++) {
  await new Promise<void>((resolve, reject) => {
    http.get(base, { agent: false }, (res) => {
      pids.add(String(res.headers["x-worker-pid"]));
      res.resume();
      res.on("end", resolve);
    }).on("error", reject);
  });
}
expect("both cluster workers answer", pids.size === 2);

const good = await mod.loadRun(`${base}/`, { requests: 200, concurrency: 8 });
expect("200 requests, none failed", good.requests === 200 && good.failed === 0);
expect("throughput is a positive whole number",
  Number.isInteger(good.throughput) && good.throughput > 0);
expect("percentiles are positive and ordered",
  good.p50 > 0 && good.p50 <= good.p95 && good.p95 <= good.p99);
expect("times have one decimal", [good.p50, good.p95, good.p99]
  .every((ms) => Math.round(ms * 10) / 10 === ms));
const bad = await mod.loadRun(`${base}/missing`, { requests: 20, concurrency: 4 });
expect("a 404 counts as failed, 20 of 20", bad.failed === 20 && bad.requests === 20);

const refused = await mod.loadRun(`http://127.0.0.1:${await freePort()}/`,
  { requests: 5, concurrency: 2 }).catch(() => undefined);
expect("a refused connection counts as failed, 5 of 5, and does not throw",
  refused?.failed === 5 && refused.requests === 5);

let inFlight = 0;
let most = 0;
const slow = http.createServer((_req, res) => {
  most = Math.max(most, ++inFlight);
  setTimeout(() => {
    inFlight--;
    res.end("ok");
  }, 20);
});
await new Promise<void>((resolve) => slow.listen(0, "127.0.0.1", resolve));
const address = slow.address() as AddressInfo;
await mod.loadRun(`http://127.0.0.1:${address.port}/`, { requests: 40, concurrency: 5 });
slow.closeAllConnections();
slow.close();
expect("never more than 5 requests at once, and 5 are used", most === 5);

if (problems.length === 0) {
  console.log("PASS: 2 workers, 200 requests, 0 failed, 404s counted, p50 <= p99");
} else {
  const count = `${problems.length} of ${total} checks failed`;
  console.log(`FAIL: ${count}, first: ${problems[0]}`);
  process.exitCode = 1;
}
