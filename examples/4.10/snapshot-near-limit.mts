// file: examples/4.10/snapshot-near-limit.mts
// Runs a child with --max-old-space-size=48 and --heapsnapshot-near-heap-limit=1 that
// keeps allocating until V8 aborts. The child runs in a temp folder that is removed in
// `finally`; the parent waits at most 30 s, then kills the child by pid.
// Usage: node examples/4.10/snapshot-near-limit.mts [--samples]
import { spawn } from "node:child_process";
import { mkdtempSync, readdirSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

if (process.argv[2] === "child") {
  const kept: number[][] = [];
  for (;;) kept.push(new Array<number>(100_000).fill(1));
}

const env = { ...process.env };
delete env["NODE_OPTIONS"];
const dir = mkdtempSync(join(tmpdir(), "snap-"));
const child = spawn(
  process.execPath,
  ["--max-old-space-size=48", "--heapsnapshot-near-heap-limit=1",
    process.argv[1] ?? "", "child"],
  { cwd: dir, env, stdio: ["ignore", "pipe", "pipe"] },
);
let output = "";
for (const stream of [child.stdout, child.stderr]) {
  stream.setEncoding("utf8");
  stream.on("data", (chunk: string) => (output += chunk));
}
const timer = setTimeout(() => process.kill(child.pid ?? 0, "SIGKILL"), 30_000);
try {
  const [code, signal] = await new Promise<[number | null, string | null]>((resolve) =>
    child.on("close", (c, s) => resolve([c, s])),
  );
  const files = readdirSync(dir).filter((f) => f.endsWith(".heapsnapshot"));
  if (process.argv[2] === "--samples") {
    const sizes = files.map((f) => statSync(join(dir, f)).size);
    console.log(`snapshot bytes ${sizes.join(",")}`);
  } else {
    console.log(`child ended with code ${code}, signal ${signal}`);
    console.log(`snapshot files written: ${files.length}`);
    const wrote = output.split("\n").filter((l) => l.startsWith("Wrote snapshot"));
    console.log(`"Wrote snapshot" lines in the output: ${wrote.length}`);
    console.log(`output contains FATAL ERROR: ${output.includes("FATAL ERROR")}`);
  }
} finally {
  clearTimeout(timer);
  rmSync(dir, { recursive: true, force: true });
}
