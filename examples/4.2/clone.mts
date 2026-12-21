// file: examples/4.2/clone.mts (what postMessage copies, and what it refuses)
import { Worker } from "node:worker_threads";

class Money {
  amountMinor: number;
  constructor(amountMinor: number) {
    this.amountMinor = amountMinor;
  }
  get label(): string {
    return `${this.amountMinor / 100} EUR`;
  }
}

const loop: { name: string; self?: unknown } = { name: "loop" };
loop.self = loop;
const failure = new RangeError("qty out of range", { cause: "qty=-1" });

const samples: Array<[string, unknown]> = [
  ["Map of Set", new Map([["tags", new Set(["gift", "rush"])]])],
  ["Date", new Date("2026-12-20T10:00:00Z")],
  ["BigInt and undefined", { cents: 12345678901234567890n, note: undefined }],
  ["cycle", loop],
  ["class instance", new Money(500)],
  ["Error", failure],
  ["function", () => 1],
];

const worker = new Worker(new URL("./w-clone.mts", import.meta.url));
const received: Array<[string, unknown]> = [];
worker.on("message", (value) => {
  const label = samples[received.length]?.[0] ?? "?";
  received.push([label, value]);
  if (label === "Error") {
    const e = value as Error;
    console.log(label, "->", e.name, e.message, "cause:", e.cause);
    const line = e.stack?.split("\n")[1]?.trim().replace(process.cwd(), "<cwd>");
    console.log("  stack line 2:", line);
  } else if (label === "class instance") {
    const m = value as Money;
    const isMoney = m instanceof Money;
    console.log(label, "->", m, "| label:", m.label);
    console.log("  instanceof Money:", isMoney);
  } else {
    console.log(label, "->", value);
  }
});

for (const [label, value] of samples) {
  try {
    worker.postMessage(value);
  } catch (e) {
    console.log(label, "-> throws", (e as Error).name, "|", (e as Error).message);
  }
}
setTimeout(() => void worker.terminate(), 300);
