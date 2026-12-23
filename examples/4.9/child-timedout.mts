// file: examples/4.9/child-timedout.mts
// spawn with a timeout, then the timedOut flag. @types/node 26.6.6 does not declare
// it, so a narrowed type reads it. The second child ignores SIGTERM in its own script.
import { spawn, type ChildProcess } from "node:child_process";
import { once } from "node:events";
import { setTimeout as sleep } from "node:timers/promises";

type Timed = ChildProcess & { readonly timedOut?: boolean };
const stubborn = "process.on('SIGTERM', () => {}); setInterval(() => {}, 1000)";

function alive(pid: number): boolean {
  try { process.kill(pid, 0); return true; } catch { return false; }
}

for (const killSignal of ["SIGTERM", "SIGKILL"] as const) {
  const child: Timed = spawn(process.execPath, ["-e", stubborn],
    { timeout: 300, killSignal });
  const pid = child.pid as number;
  const closed = once(child, "close");
  await Promise.race([closed, sleep(1000)]);
  console.log(`${killSignal}: after 1 s alive=${alive(pid)} timedOut=${child.timedOut}`);
  if (alive(pid)) { process.kill(pid, "SIGKILL"); await closed; }
  console.log(`${killSignal}: signalCode=${child.signalCode} killed=${child.killed}`);
}
