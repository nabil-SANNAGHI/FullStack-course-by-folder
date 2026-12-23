// file: examples/4.10/quiz/quiz.mts
// The 4.10.15 quiz: one line of output for each of the nine items. Children run
// process.execPath, are bounded by a timer and killed by pid.
// Usage: env -u NODE_OPTIONS node --disable-warning=ExperimentalWarning \
//          examples/4.10/quiz/quiz.mts
import { spawn } from "node:child_process";
import { AsyncLocalStorage } from "node:async_hooks";
import { EventEmitter } from "node:events";
import { setImmediate as tick } from "node:timers/promises";
import { queryObjects, startCpuProfile } from "node:v8";
import { summarize } from "../cpu-self-total.mts";
import { makeHandler, Tracked } from "../leak-shapes-lib.mts";

if (process.argv[2] === "child") {
  const kept: number[][] = [];
  for (;;) kept.push(new Array<number>(100_000).fill(1));
}

const warnings: string[] = [];
process.on("warning", (w) => {
  if (w.name === "MaxListenersExceededWarning") warnings.push(w.name);
});
const live = (): number => queryObjects(Tracked, { format: "count" }) as number;

const MiB = 1_048_576;
const before = process.memoryUsage();
const big = Buffer.alloc(50 * MiB);
const after = process.memoryUsage();
const grew = (Object.keys(before) as (keyof typeof before)[])
  .filter((k) => after[k] - before[k] >= 40 * MiB);
console.log(`1 grew by 40 MiB or more (${big.length / MiB} MiB held):`, grew.join(" "));

const child = spawn(process.execPath,
  ["--max-old-space-size=48", "--trace-gc", process.argv[1] ?? "", "child"],
  { stdio: ["ignore", "pipe", "ignore"] });
let trace = "";
child.stdout.setEncoding("utf8");
child.stdout.on("data", (chunk: string) => (trace += chunk));
const timer = setTimeout(() => process.kill(child.pid ?? 0, "SIGKILL"), 20_000);
const [code, signal] = await new Promise<[number | null, string | null]>((resolve) =>
  child.on("close", (c, s) => resolve([c, s])));
clearTimeout(timer);
console.log(`2 exit: code=${code} signal=${signal}`);
const gc = /\d+ ms: (\S+) ([\d.]+) \([\d.]+\) -> ([\d.]+) \(/;
const gcLines = trace.split("\n").map((l) => gc.exec(l)).filter((m) => m !== null);
const last = gcLines.slice(-2);
console.log("3 last two GC kinds:", last.map((m) => m[1]).join(" "),
  "| before = after:", last.map((m) => m[2] === m[3]).join(" "));

const frame = (functionName: string) => ({ functionName });
const rows = summarize({
  nodes: [
    { id: 1, callFrame: frame("(root)"), children: [2] },
    { id: 2, callFrame: frame("handle"), children: [3] },
    { id: 3, callFrame: frame("parse") },
  ],
  samples: [2, 3, 3, 3],
  timeDeltas: [100, 100, 900, 900],
});
const handle = rows.find((r) => r.name === "handle");
console.log(`4 handle: self ${handle?.selfUs} us, total ${handle?.totalUs} us`);

const running = startCpuProfile();
console.log("5 stop() returns a", typeof running.stop());

const cache = new Map<number, Tracked>();
for (let i = 0; i < 100; i++) cache.set(i, new Tracked(i));
const newest = cache.get(99);
cache.clear();
console.log("6 live Tracked after clear():", live(), `(newest id ${newest?.id})`);

const context = makeHandler("context", "badoff");
for (let i = 0; i < 3; i++) context.handle(i);
console.log("7 listeners after off(original):", context.listeners());

const abort = makeHandler("abort", "leaky");
for (let i = 0; i < 12; i++) abort.handle(i);
await tick();
console.log(`8 listeners ${abort.listeners()}, warnings ${warnings.length}`);

const bus = new EventEmitter();
const store = new AsyncLocalStorage<{ record: Tracked }>();
const seen: unknown[] = [];
const base = live();
store.run({ record: new Tracked(7) }, () => {
  bus.on("tick", AsyncLocalStorage.bind(() => seen.push(store.getStore()?.record.id)));
  bus.on("tick", () => seen.push(store.getStore()?.record.id));
});
bus.emit("tick");
const [bound, plain] = seen.map(String);
console.log(`9 bound: ${bound}, plain: ${plain}, extra live Tracked: ${live() - base}`);
