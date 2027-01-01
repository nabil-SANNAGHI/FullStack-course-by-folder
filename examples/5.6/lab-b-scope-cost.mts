// file: examples/5.6/lab-b-scope-cost.mts
// Section 5.6.12: the loop of scope-cost.mts (Section 5.6.6) against the lab application.
// Each variant is the compiled api-nest/test/serve-variant.mjs, a child process: "lab"
// (the tenant in AsyncLocalStorage, as built) and "request-N" (Scope.REQUEST guard and
// interceptor above a chain of N classes). Sequential GET /orders with `tok-ana`, 300
// requests after a warm-up of 100, five rounds, the order alternated, the median per
// request. It prints an ORDER and ratios rounded to one decimal, never a duration.
// Then server/bin/load.mts (16 at a time) against "lab" on port 3748 and "request-20" on
// port 3749, one after the other: failures and the throughput ratio only.
// It reads the LIVE tree: run `npm run build:nest` in acme-orders first. Children are
// stopped by their pid. Run from the repository root:
//   node examples/5.6/lab-b-scope-cost.mts
import { spawn } from "node:child_process";
import type { ChildProcess } from "node:child_process";
import { once } from "node:events";
import { createInterface } from "node:readline";

const SERVER = "acme-orders/api-nest/dist/api-nest/test/serve-variant.mjs";
const LOAD = "acme-orders/server/bin/load.mts";
const GET = { authorization: "Bearer tok-ana" }; // a fixture, not a credential
const names = ["lab", "request-1", "request-5", "request-20"];
const ROUNDS = 5;
const WARM_UP = 100;
const REQUESTS = 300;

interface Running {
  readonly child: ChildProcess;
  readonly port: number;
}

async function start(variant: string, port = 0): Promise<Running> {
  const child = spawn(process.execPath, [SERVER, variant, String(port)], {
    stdio: ["ignore", "pipe", "inherit"],
  });
  const lines = createInterface({ input: child.stdout });
  for await (const line of lines) {
    const found = /^listening (\d+)$/.exec(line);
    if (found?.[1] !== undefined) return { child, port: Number(found[1]) };
  }
  throw new Error(`${variant} ended before it listened`);
}

async function stop({ child }: Running): Promise<void> {
  const ended = once(child, "exit");
  child.kill("SIGTERM");
  const killer = setTimeout(() => child.kill("SIGKILL"), 2000);
  await ended;
  clearTimeout(killer);
}

async function call(url: string): Promise<void> {
  const res = await fetch(url, { headers: GET });
  await res.arrayBuffer();
  if (res.status !== 200) throw new Error(`${url}: status ${res.status}`);
}

const medians = new Map<string, number[]>(names.map((n) => [n, []]));
for (let round = 0; round < ROUNDS; round++) {
  const order = round % 2 === 0 ? names : [...names].reverse();
  for (const name of order) {
    const server = await start(name);
    const url = `http://127.0.0.1:${server.port}/orders`;
    for (let i = 0; i < WARM_UP; i++) await call(url);
    const begin = performance.now();
    for (let i = 0; i < REQUESTS; i++) await call(url);
    medians.get(name)?.push((performance.now() - begin) / REQUESTS);
    await stop(server);
  }
}
const at = (name: string, round: number): number => medians.get(name)?.[round] ?? NaN;
const median = (name: string): number =>
  [...(medians.get(name) ?? [])].sort((a, b) => a - b)[Math.floor(ROUNDS / 2)] ?? NaN;
const one = (x: number): string => (Math.round(x * 10) / 10).toFixed(1);
const ranked = [...names].sort((a, b) => median(a) - median(b));
console.log(`order of the median, fastest first: ${ranked.join(" < ")}`);
for (const name of names.slice(1)) {
  console.log(`  ${name.padEnd(10)} median ${one(median(name) / median("lab"))} x lab`);
}
const rounds = Array.from({ length: ROUNDS }, (_, r) => r);
const wins = (a: string, b: string): number =>
  rounds.filter((r) => at(a, r) < at(b, r)).length;
console.log(`rounds (of ${ROUNDS}) where lab beat request-1: ` +
  `${wins("lab", "request-1")}`);
console.log(`rounds where request-1 beat request-5: ${wins("request-1", "request-5")}`);
console.log(`rounds where request-5 beat request-20: ${wins("request-5", "request-20")}`);

interface Report {
  readonly failed: number;
  readonly throughput: number;
}
async function load(variant: string, port: number): Promise<Report> {
  const server = await start(variant, port);
  const child = spawn(process.execPath, [LOAD, `http://127.0.0.1:${port}/health`,
    "--requests", "3000", "--concurrency", "16"],
  { stdio: ["ignore", "pipe", "inherit"] });
  let text = "";
  for await (const chunk of child.stdout) text += String(chunk);
  const [code] = (await once(child, "exit")) as [number | null];
  await stop(server);
  if (code !== 0) throw new Error(`load.mts exited ${code}`);
  return JSON.parse(text) as Report;
}
const lab = await load("lab", 3748);
const deep = await load("request-20", 3749);
console.log(`load.mts, 16 at a time: failed ${lab.failed} and ${deep.failed};` +
  ` lab ${one(lab.throughput / deep.throughput)} x the throughput of request-20`);
