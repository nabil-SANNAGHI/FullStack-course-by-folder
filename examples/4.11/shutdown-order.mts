// file: examples/4.11/shutdown-order.mts
// A cut copy of a shutdown coordinator: steps in order, one timeout for the whole
// shutdown, an AbortSignal for the steps, a second signal that exits at once.
// Run with no argument for three runs; `child` is used by the third run.
import { spawn } from "node:child_process";
import { once } from "node:events";
import { setTimeout as sleep } from "node:timers/promises";

type Step = { name: string; run: (signal: AbortSignal) => Promise<void> };

async function shutdown(steps: Step[], timeoutMs: number): Promise<number> {
  const ctl = new AbortController();
  let running = "";
  let failed = false;
  const timer = setTimeout(() => ctl.abort(), timeoutMs);
  const late = new Promise<"late">((resolve) =>
    ctl.signal.addEventListener("abort", () => resolve("late")));
  const work = (async () => {
    for (const step of steps) {
      running = step.name;
      try {
        await step.run(ctl.signal);
        console.log(`step ${step.name}: ok`);
      } catch (err) {
        failed = true;
        console.log(`step ${step.name}: failed (${(err as Error).message})`);
      }
    }
    return "done" as const;
  })();
  const result = await Promise.race([work, late]);
  clearTimeout(timer);
  if (result === "done") return failed ? 1 : 0;
  console.log(`timeout after ${timeoutMs} ms while running: ${running}`);
  console.log(`still active: ${process.getActiveResourcesInfo().join(", ")}`);
  return 1;
}

const ok = (name: string): Step => ({ name, run: async () => {} });
const fails: Step = { name: "drain", run: async () => { throw new Error("boom"); } };
const stuck: Step = {
  name: "drain",
  run: () => { setInterval(() => {}, 1000); return new Promise<void>(() => {}); },
};

if (process.argv[2] === "child") {
  let signals = 0;
  process.on("SIGTERM", () => {
    signals += 1;
    if (signals === 2) {
      console.log("second signal: exit at once");
      process.exit(1);
    }
    console.log("first signal: shutting down");
    void shutdown([ok("not ready"), stuck], 5000).then((code) => process.exit(code));
  });
  console.log("ready");
  await sleep(10_000);
} else {
  console.log("run 1: a failing step");
  console.log(`exit code ${await shutdown([ok("not ready"), fails, ok("flush")], 500)}`);
  console.log("run 2: a step that never ends");
  const code = await shutdown([ok("not ready"), stuck, ok("flush")], 150);
  console.log(`exit code ${code}`);
  console.log("run 3: two signals");
  const child = spawn(process.execPath, [process.argv[1] ?? "", "child"], {
    stdio: ["ignore", "pipe", "inherit"],
  });
  const kill = setTimeout(() => child.kill("SIGKILL"), 8000);
  child.stdout.setEncoding("utf8");
  const lines = (async function* () {
    let rest = "";
    for await (const chunk of child.stdout) {
      rest += chunk as string;
      const parts = rest.split("\n");
      rest = parts.pop() ?? "";
      yield* parts;
    }
  })();
  for await (const line of lines) {
    console.log(`child: ${line}`);
    if (line === "ready" || line === "first signal: shutting down") {
      await sleep(100);
      child.kill("SIGTERM");
    }
  }
  const [exitCode] = await once(child, "close");
  clearTimeout(kill);
  console.log(`child exit code ${exitCode}`);
  process.exit(0);
}
