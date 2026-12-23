// file: examples/4.10/trace-gc.mts
// Runs a child Node.js with --trace-gc over a small allocation loop (a quarter of
// the rows are kept, the rest die at once) and reads the trace the child prints.
// Usage: node examples/4.10/trace-gc.mts            checks (stable)
//        node examples/4.10/trace-gc.mts --lines    sample lines, numbers vary
import { spawn } from "node:child_process";

if (process.argv[2] === "child") {
  const kept: string[][] = [];
  let made = 0;
  for (let i = 0; i < 400_000; i++) {
    const row = [`order-${i}`, `sku-${i % 97}`];
    made += row.length;
    if (i % 4 === 0) kept.push(row);
  }
  console.log(`child done: ${made} strings made, ${kept.length} rows kept`);
  process.exit(0);
}

const env = { ...process.env };
delete env["NODE_OPTIONS"];
const child = spawn(process.execPath, ["--trace-gc", process.argv[1] ?? "", "child"], {
  env,
  stdio: ["ignore", "pipe", "pipe"],
});
let out = "";
let err = "";
child.stdout.setEncoding("utf8");
child.stderr.setEncoding("utf8");
child.stdout.on("data", (chunk: string) => (out += chunk));
child.stderr.on("data", (chunk: string) => (err += chunk));
const timer = setTimeout(() => process.kill(child.pid ?? 0, "SIGKILL"), 20_000);
await new Promise((resolve) => child.on("close", resolve));
clearTimeout(timer);

// [pid:isolate]  ms: kind used (committed) -> used (committed) MB, pooled: MB,
// a pair of times ms (average mu = .., current mu = ..) reason;
const trace = new RegExp(
  [
    /^\[(\d+):(0x[0-9a-f]+)\]\s+(\d+) ms: (.+?) /,
    /([\d.]+) \(([\d.]+)\) -> ([\d.]+) \(([\d.]+)\) MB, pooled: [\d.]+ MB, /,
    /([\d.]+) \/ ([\d.]+) ms.*\(average mu = ([\d.]+), current mu = ([\d.]+)\) /,
    /(.*?);?\s*$/,
  ]
    .map((part) => part.source)
    .join(""),
);
const lines = out.split("\n").filter((line) => line.startsWith("["));
const parsed = lines.map((line) => trace.exec(line));

if (process.argv[2] === "--lines") {
  const wrap = (text: string): string[] => {
    const rows: string[] = [];
    let rest = text;
    while (rest.length > 86) {
      const cut = rest.lastIndexOf(" ", 86);
      rows.push(rest.slice(0, cut));
      rest = "    " + rest.slice(cut + 1);
    }
    return [...rows, rest];
  };
  const norm = (line: string): string =>
    line.replace(/^\[\d+:0x[0-9a-f]+\]/, "[<pid>:<addr>]");
  const first = lines.find((line) => /\bScavenge\b/.test(line)) ?? "";
  const full = lines.find((line) => /Mark-Compact/.test(line)) ?? "";
  for (const line of [first, full]) {
    console.log(wrap(norm(line).trimEnd()).join("\n"));
  }
  const m = parsed.find((hit) => hit !== null && hit[4] === "Scavenge");
  if (m !== undefined && m !== null) {
    console.log(`kind: ${m[4]}, ${m[3]} ms after start, reason: ${m[13]}`);
    console.log(`used before ${m[5]} MB (committed ${m[6]}), after ${m[7]} MB`);
    console.log(`times: ${m[9]} / ${m[10]} ms, mu: average ${m[11]}, current ${m[12]}`);
  }
  const kinds = new Map<string, number>();
  for (const hit of parsed) {
    const kind = hit?.[4] ?? "(unparsed)";
    kinds.set(kind, (kinds.get(kind) ?? 0) + 1);
  }
  console.log(`lines per kind: ${[...kinds].map(([k, n]) => `${k}=${n}`).join(", ")}`);
} else {
  console.log(`trace lines: ${lines.length > 0}, all parsed: ${parsed.every(Boolean)}`);
  console.log(`trace went to stdout: ${lines.length > 0}, to stderr: ${err !== ""}`);
  console.log(`child's own line in the same stream: ${out.includes("child done")}`);
}
