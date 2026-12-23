// file: examples/4.9/child-abort.mts
// An abort with `killSignal: "SIGKILL"` and a child that ignores SIGTERM: which signal
// does the abort send? `execFile` and `spawn` get the same options; the child is checked
// 700 ms after the abort. A child still alive is killed by pid at the end.
import { execFile, spawn } from "node:child_process";
import type { ChildProcess } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";

const stubborn = "process.on('SIGTERM', () => {}); setInterval(() => {}, 1000)";

function alive(pid: number): boolean {
  try { process.kill(pid, 0); return true; } catch { return false; }
}

interface Started { readonly child: ChildProcess; readonly errorName: () => string }

const starters: Record<string, (signal: AbortSignal) => Started> = {
  execFile(signal) {
    let name = "none";
    const child = execFile(process.execPath, ["-e", stubborn],
      { killSignal: "SIGKILL", signal }, (error) => { name = error?.name ?? "none"; });
    return { child, errorName: () => name };
  },
  spawn(signal) {
    let name = "none";
    const child = spawn(process.execPath, ["-e", stubborn],
      { killSignal: "SIGKILL", signal });
    child.on("error", (error) => { name = error.name; });
    return { child, errorName: () => name };
  },
};

for (const [label, start] of Object.entries(starters)) {
  const controller = new AbortController();
  const { child, errorName } = start(controller.signal);
  const pid = child.pid as number;
  const closed = new Promise<void>((resolve) => child.once("close", () => resolve()));
  await sleep(300);
  controller.abort();
  await sleep(700);
  const stillAlive = alive(pid);
  console.log(`${label}: error=${errorName()} alive=${stillAlive} ` +
    `signalCode=${child.signalCode}`);
  if (stillAlive) { process.kill(pid, "SIGKILL"); await closed; }
}
