// file: examples/4.10/oom.mts
// Runs a child Node.js with --max-old-space-size=48 that keeps allocating until V8
// aborts. The parent waits at most 20 s, then kills the child by pid.
// Usage: node examples/4.10/oom.mts            checks (the child is this file)
//        node examples/4.10/oom.mts --report   prints V8's report, numbers vary
import { spawn } from "node:child_process";

if (process.argv[2] === "child") {
  const kept: number[][] = [];
  for (;;) kept.push(new Array<number>(100_000).fill(1));
}

const env = { ...process.env };
delete env["NODE_OPTIONS"];
const child = spawn(
  process.execPath,
  ["--max-old-space-size=48", process.argv[1] ?? "", "child"],
  { env, stdio: ["ignore", "ignore", "pipe"] },
);
let stderr = "";
child.stderr.setEncoding("utf8");
child.stderr.on("data", (chunk: string) => (stderr += chunk));
const timer = setTimeout(() => process.kill(child.pid ?? 0, "SIGKILL"), 20_000);
const [code, signal] = await new Promise<[number | null, string | null]>((resolve) =>
  child.on("close", (c, s) => resolve([c, s])),
);
clearTimeout(timer);

// A line longer than 90 characters is wrapped at a space, continuation lines indented.
function wrap(line: string): string[] {
  const out: string[] = [];
  let rest = line;
  while (rest.length > 88) {
    const cut = rest.lastIndexOf(" ", 88);
    out.push(rest.slice(0, cut));
    rest = "    " + rest.slice(cut + 1);
  }
  return [...out, rest];
}

const lines = stderr
  .replaceAll(/0x[0-9a-f]+/g, "<addr>")
  .replace(/\[\d+:/g, "[<pid>:")
  .split("\n");
const pattern = /Mark-Compact ([\d.]+) \(([\d.]+)\) -> ([\d.]+) \(([\d.]+)\)/;
const sizes = lines.flatMap((line) => pattern.exec(line) ?? []).length;
const last = lines.filter((line) => pattern.test(line)).slice(-2);
const same = last.map((line) => {
  const m = pattern.exec(line);
  return m !== null && m[1] === m[3];
});
const fatal = wrap(lines.find((line) => line.startsWith("FATAL ERROR")) ?? "(none)");

if (process.argv[2] === "--report") {
  const keep = lines.filter((line) => !/^\s*\d+: <addr>/.test(line));
  console.log(keep.flatMap(wrap).join("\n").trimEnd());
} else {
  console.log(`exit code ${code}, signal ${signal}`);
  console.log(`Mark-Compact lines in the report: ${sizes > 0}`);
  console.log(`last two Mark-Compact lines have before equal to after: ${same}`);
  console.log(fatal.join("\n"));
}
