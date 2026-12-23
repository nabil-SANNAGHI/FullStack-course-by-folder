// file: examples/4.11/clinic-probe-stall.mts
// A child server (about 60 MiB of heap, --heapsnapshot-signal=SIGUSR2) answers /livez.
// The parent probes it every 100 ms with a timeout, sends SIGUSR2 after three good
// answers and stops when the snapshot file exists and three probes later answered.
// A supervisor that restarts after 3 failures in a row would restart on a streak of 3.
// Usage: node clinic-probe-stall.mts <timeout ms> [--samples]  (ports 3693, 3694)
import { spawn } from "node:child_process";
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import http from "node:http";

if (process.argv[2] === "child") {
  const port = Number(process.argv[3]);
  const kept: string[][] = [];
  while (process.memoryUsage().heapUsed < 60 * 1024 * 1024) {
    kept.push(Array.from({ length: 1_000 }, (_, i) => `order-${kept.length}-${i}`));
  }
  http.createServer((_req, res) => res.writeHead(200).end("ok"))
    .listen(port, "127.0.0.1", () => console.log("ready"));
} else {
  const timeoutMs = Number(process.argv[2]);
  const probePort = 3693 + (timeoutMs > 1000 ? 1 : 0);
  const dir = mkdtempSync(join(tmpdir(), "stall-"));
  const env = { ...process.env };
  delete env["NODE_OPTIONS"];
  const args = ["--heapsnapshot-signal=SIGUSR2", process.argv[1] ?? "", "child",
    String(probePort)];
  const stdio: ["ignore", "pipe", "inherit"] = ["ignore", "pipe", "inherit"];
  const child = spawn(process.execPath, args, { cwd: dir, env, stdio });
  const pid = child.pid ?? 0;
  const probe = async (): Promise<boolean> => {
    try {
      const url = `http://127.0.0.1:${probePort}/livez`;
      return (await fetch(url, { signal: AbortSignal.timeout(timeoutMs) })).ok;
    } catch {
      return false;
    }
  };
  const written = (): boolean =>
    readdirSync(dir).some((f) => f.endsWith(".heapsnapshot"));
  try {
    await new Promise((resolve) => child.stdout.once("data", resolve));
    let streak = 0;
    let worst = 0;
    let good = 0;
    let after = 0;
    let sent = false;
    const end = Date.now() + 30_000;
    while (Date.now() < end && !(written() && after >= 3)) {
      const ok = await probe();
      streak = ok ? 0 : streak + 1;
      worst = Math.max(worst, streak);
      good += ok ? 1 : 0;
      if (written() && ok) after += 1;
      if (!sent && good >= 3) {
        process.kill(pid, "SIGUSR2");
        sent = true;
      }
      await sleep(100);
    }
    const label = `timeout ${String(timeoutMs).padStart(5)} ms`;
    const tail = `snapshot written ${written()}, 3 failures in a row: ${worst >= 3}`;
    console.log(`${label}: ${tail}`);
    if (process.argv[3] === "--samples") console.log(`${label}: worst streak ${worst}`);
  } finally {
    try {
      process.kill(pid, "SIGKILL");
    } catch {
      // already gone
    }
    await sleep(300);
    rmSync(dir, { recursive: true, force: true });
  }
}
