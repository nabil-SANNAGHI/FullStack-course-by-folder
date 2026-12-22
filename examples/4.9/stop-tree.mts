// file: examples/4.9/stop-tree.mts
// Stops a shell and the sleeping grandchild it started, twice: child.kill() against
// a group kill. State is read with ps; every child is killed by pid in `finally`.
import { execFile, spawn } from "node:child_process";
import { once } from "node:events";
import { promisify } from "node:util";
import { setTimeout as sleep } from "node:timers/promises";

const run = promisify(execFile);
const script = "sleep 61 & echo $!; wait $!";

async function ps(pid: number, parent: number): Promise<string> {
  try {
    const { stdout } = await run("ps", ["-o", "stat=,ppid=", "-p", String(pid)]);
    const [stat, ppid] = stdout.trim().split(/\s+/);
    const owner = ppid === "1" ? "1" : ppid === String(parent) ? "<shell>" : "?";
    return `STAT ${stat} PPID ${owner}`;
  } catch { return "gone"; }
}

async function stop(detached: boolean): Promise<void> {
  const stdio: ["ignore", "pipe", "ignore"] = ["ignore", "pipe", "ignore"];
  const child = spawn("sh", ["-c", script], { detached, stdio });
  const pid = child.pid as number;
  if (detached) child.unref();
  const [out] = await once(child.stdout, "data") as [Buffer];
  const grand = Number(out.toString());
  console.log(`before: grandchild ${await ps(grand, pid)}`);
  const sent = detached ? process.kill(-pid, "SIGTERM") : child.kill();
  console.log(`${detached ? "process.kill(-pid)" : "child.kill()"} -> ${sent}`);
  try {
    await Promise.race([once(child, "close"), sleep(2000)]);
    console.log(`child: exitCode ${child.exitCode} signalCode ${child.signalCode}`);
    await sleep(500);
    console.log(`after:  grandchild ${await ps(grand, pid)}`);
  } finally {
    if (child.exitCode === null && child.signalCode === null) child.kill("SIGKILL");
    try { process.kill(grand, "SIGKILL"); } catch { /* already gone */ }
  }
  let gone = false;
  for (let i = 0; i < 100 && !gone; i++) {
    gone = (await ps(grand, pid)) === "gone";
    if (!gone) await sleep(50);
  }
  console.log(`end:    grandchild gone within 5 s: ${gone}`);
}

console.log(`pid 1 is ${(await run("ps", ["-o", "comm=", "-p", "1"])).stdout.trim()}`);
console.log("-- plain kill");
await stop(false);
console.log("-- group kill");
await stop(true);
