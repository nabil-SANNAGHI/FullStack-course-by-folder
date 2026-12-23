// file: examples/4.9/clinic.mts
// Case 1 of the 4.9.13 clinic. Usage: <broken|fixed>. A timeout of 300 ms ends a
// 61 s sleep. Every sleep is killed by pid in `finally`; waits are bounded.
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { setTimeout as sleep } from "node:timers/promises";

const run = promisify(execFile);
const mode = process.argv[2] ?? "broken";

async function alive(pid: number): Promise<boolean> {
  try { process.kill(pid, 0); return true; } catch { return false; }
}

let sleeper = 0;
try {
  if (mode === "broken") {
    const shell = "sleep 61 > /dev/null & echo $!; wait";
    const { stdout } = await run("sh", ["-c", shell], { timeout: 300 })
      .catch((error: { stdout: string }) => error);
    sleeper = Number(stdout.trim());
    console.log("sh with timeout: the shell was killed");
  } else {
    const child = run("sleep", ["61"], { timeout: 300 });
    sleeper = child.child.pid as number;
    await child.catch(() => undefined);
    console.log("sleep with timeout: the program was killed");
  }
  await sleep(500);
  console.log(`sleep 61 still alive after 500 ms: ${await alive(sleeper)}`);
} finally {
  if (sleeper > 0) try { process.kill(sleeper, "SIGKILL"); } catch { /* gone */ }
}
