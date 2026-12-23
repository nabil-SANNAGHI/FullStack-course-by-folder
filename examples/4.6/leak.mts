// file: examples/4.6/leak.mts
// The listener limit warning. Pick a case: node leak.mts <mode>
import { EventEmitter, getEventListeners, getMaxListeners } from "node:events";
import { setMaxListeners } from "node:events";

const mode = process.argv[2] ?? "default";
const tick = () => new Promise((resolve) => setTimeout(resolve, 20));
const seen: string[] = [];
process.on("warning", (w: NodeJS.ErrnoException & { type?: string; count?: number }) => {
  seen.push(`${w.name} type=${w.type} count=${w.count}`);
});

const bus = new EventEmitter();
let signal: AbortSignal | undefined;
let total = 30;
if (mode === "limit20") {
  bus.setMaxListeners(20);
} else if (mode === "unlimited") {
  bus.setMaxListeners(0);
  total = 50;
} else if (mode === "abort" || mode === "abort5") {
  signal = new AbortController().signal;
  total = mode === "abort" ? 12 : 7;
  if (mode === "abort5") setMaxListeners(5, signal);
  console.log("getMaxListeners(signal):", getMaxListeners(signal));
}

for (let i = 1; i <= total; i++) {
  if (signal) signal.addEventListener("abort", () => {}, { once: true });
  else bus.on("order", () => {});
  if (i === 10 || i === 11 || i === 12) console.log("added", i, "warnings", seen.length);
}
await tick();
const found = signal
  ? getEventListeners(signal, "abort")
  : getEventListeners(bus, "order");
const count = found.length;
const limit = getMaxListeners(signal ?? bus);
console.log("listeners", count, "limit", limit, "warnings", seen.length);
for (const line of seen) console.log("process saw:", line);
