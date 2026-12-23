// file: examples/4.10/bigger-heap.mts
// The leaky Map loop of Section 4.10.8 in a child process, under two heap limits
// (flags 48 and 96, MiB). The child prints its count every 1,000 records until V8
// aborts it. The parent waits at most 30 s per child and kills it by pid.
// Usage: env -u NODE_OPTIONS node examples/4.10/bigger-heap.mts [--samples]
import { spawn } from "node:child_process";

if (process.argv[2] === "child") {
  const kept = new Map<number, string>();
  for (let id = 0; ; id++) {
    kept.set(id, "x".repeat(1_024));
    if (id % 1_000 === 0) console.log(id);
  }
}

async function run(flag: number): Promise<{ count: number; end: string }> {
  const env = { ...process.env };
  delete env["NODE_OPTIONS"];
  const child = spawn(process.execPath,
    [`--max-old-space-size=${flag}`, process.argv[1] ?? "", "child"],
    { env, stdio: ["ignore", "pipe", "ignore"] });
  let out = "";
  child.stdout.setEncoding("utf8");
  child.stdout.on("data", (chunk: string) => (out += chunk));
  const timer = setTimeout(() => process.kill(child.pid ?? 0, "SIGKILL"), 30_000);
  const [code, signal] = await new Promise<[number | null, string | null]>((resolve) =>
    child.on("close", (c, s) => resolve([c, s])));
  clearTimeout(timer);
  const last = out.trim().split("\n").pop() ?? "0";
  return { count: Number(last), end: `code ${code}, signal ${signal}` };
}

const small = await run(48);
const big = await run(96);
if (process.argv[2] === "--samples") {
  console.log(`flag 48: last count ${small.count}`);
  console.log(`flag 96: last count ${big.count}`);
} else {
  console.log(`flag 48 ended: ${small.end}`);
  console.log(`flag 96 ended: ${big.end}`);
  const more = big.count > small.count;
  console.log(`the larger limit kept more records before the abort: ${more}`);
}
