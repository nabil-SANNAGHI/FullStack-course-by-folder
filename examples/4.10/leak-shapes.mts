// file: examples/4.10/leak-shapes.mts
// Runs each shape and variant of leak-shapes-lib.mts in its own child process: 2,000
// requests, then the live count of Tracked (v8.queryObjects, which collects first),
// the listeners on the shared target, the active timeouts and the
// MaxListenersExceededWarning count (read after one tick: a warning is emitted on the
// next tick). The children are bounded by a timeout.
// Usage: env -u NODE_OPTIONS node --disable-warning=ExperimentalWarning \
//          examples/4.10/leak-shapes.mts
import { spawnSync } from "node:child_process";
import { setImmediate as tick } from "node:timers/promises";
import { queryObjects } from "node:v8";
import { makeHandler, Tracked } from "./leak-shapes-lib.mts";
import type { Shape } from "./leak-shapes-lib.mts";

const REQUESTS = 2_000;
const rows: [Shape, string, string[]][] = [
  ["cache", "leaky", []], ["cache", "fixed", []],
  ["emitter", "leaky", []], ["emitter", "fixed", []],
  ["timer", "leaky", []], ["timer", "unref", []], ["timer", "fixed", []],
  ["abort", "leaky", []], ["abort", "fixed", []], ["abort", "target", []],
  ["context", "leaky", []], ["context", "badoff", []], ["context", "fixed", []],
  ["context", "unbound", []], ["context", "timer", []],
  ["context", "timer-cleared", []],
  ["context", "leaky", ["--no-async-context-frame"]],
  ["array", "leaky", []], ["array", "fixed", []],
];

if (process.argv[2] === "child") {
  const [shape, variant] = [process.argv[3] as Shape, process.argv[4] ?? ""];
  let warns = 0;
  process.on("warning", (w) => {
    if (w.name === "MaxListenersExceededWarning") warns++;
  });
  const handler = makeHandler(shape, variant);
  for (let i = 0; i < REQUESTS; i++) handler.handle(i);
  await tick();
  const timeouts = process.getActiveResourcesInfo().filter((n) => n === "Timeout");
  const live = queryObjects(Tracked, { format: "count" });
  console.log(JSON.stringify([live, handler.listeners(), timeouts.length, warns]));
  process.exit(0);
} else {
  const cell = (v: unknown, w: number): string => String(v ?? "-").padStart(w);
  console.log("shape    variant                 live listeners timeouts warnings");
  for (const [shape, variant, flags] of rows) {
    const run = spawnSync(process.execPath,
      [...process.execArgv, ...flags, process.argv[1] ?? "", "child", shape, variant],
      { timeout: 60_000, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
    const got = JSON.parse(run.stdout || "[]") as unknown[];
    const name = flags.length > 0 ? `${variant} (no frame)` : variant;
    const head = `${shape.padEnd(8)} ${name.padEnd(21)}`;
    console.log(head + [6, 10, 9, 9].map((w, i) => cell(got[i], w)).join(""));
  }
}
