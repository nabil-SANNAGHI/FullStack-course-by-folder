// file: examples/4.9/child-limits.mts
// Five ways a promisified execFile can fail, one tiny child each, then the 13 bytes
// of "中文测试" against maxBuffer. Sample table: one run, timings not printed.
import { execFile, type ChildProcess } from "node:child_process";
import { promisify } from "node:util";

const run = promisify(execFile);
const node = process.execPath;
const hang = "setInterval(() => {}, 1000)";
const ac = new AbortController();
type Call = Promise<unknown> & { child: ChildProcess };
const cases: [string, Call][] = [
  ["exit 4", run(node, ["-e", "process.exit(4)"])],
  ["timeout", run(node, ["-e", hang], { timeout: 300 })],
  ["abort", run(node, ["-e", hang], { signal: ac.signal })],
  ["maxBuffer", run(node, ["-e", "console.log('x'.repeat(5000))"], { maxBuffer: 1000 })],
  ["not found", run("no-such-binary-xyz", [])],
];
setTimeout(() => ac.abort(), 300);

console.log("case       name        timedOut stdout signalCode code");
const settled = await Promise.allSettled(cases.map(([, pending]) => pending));
for (const [i, result] of settled.entries()) {
  if (result.status === "rejected") {
    const err = result.reason as Record<string, unknown>;
    const out = typeof err.stdout === "string" ? err.stdout.length : "-";
    const sig = cases[i]![1].child.signalCode;
    console.log(`${cases[i]![0].padEnd(10)} ${String(err.name).padEnd(11)} ` +
      `${String(err.timedOut).padEnd(8)} ${String(out).padEnd(6)} ` +
      `${String(sig).padEnd(10)} ${err.code}`);
  }
}

const text = "中文测试";
console.log(`"${text}": ${text.length} characters, ${Buffer.byteLength(text)} bytes` +
  " (console.log adds a newline: 13)");
const code = "console.log('" + text + "')";
try {
  await run(node, ["-e", code], { maxBuffer: 12 });
} catch (e) {
  console.log(`maxBuffer 12: ${(e as { code: string }).code}`);
}
const ok = await run(node, ["-e", code], { maxBuffer: 13 });
console.log(`maxBuffer 13: stdout ${Buffer.byteLength(ok.stdout)} bytes`);
