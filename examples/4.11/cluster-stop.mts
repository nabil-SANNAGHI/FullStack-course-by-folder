// file: examples/4.11/cluster-stop.mts
// Plain node:cluster, no Acme import. One file, three roles: the driver (no argument)
// runs a primary of four kinds while a slow upload is in flight; `primary <kind>` is
// that primary; a forked worker serves POSTs. Kinds: naive (the primary has no stop),
// signal (SIGTERM to each worker), disconnect (worker.disconnect()), no-stop (as
// signal, but the restart policy is left on), disconnect-on (as disconnect, policy
// left on). The stand-in policy reads worker.exitedAfterDisconnect, as the real one.
import cluster, { type Worker } from "node:cluster";
import { spawn } from "node:child_process";
import http from "node:http";
import { once } from "node:events";
import { createInterface } from "node:readline";
import { setTimeout as sleep } from "node:timers/promises";

const kind = process.argv[3] ?? "";
const alive = (pid: number): boolean => {
  try { return process.kill(pid, 0); } catch { return false; }
};

if (cluster.isWorker) {
  const server = http.createServer((req, res) => {
    let bytes = 0;
    req.on("data", (chunk: Buffer) => { bytes += chunk.length; });
    req.on("end", () => res.end(`got ${bytes} bytes`));
  });
  server.listen(0);
  process.once("SIGTERM", () => {
    server.close(() => process.exit(0));
    server.closeIdleConnections();
  });
} else if (process.argv[2] === "primary") {
  let restarting = true; // stands in for the restart policy of Section 4.9.8
  let forks = 0;
  const pids: number[] = [];
  const fork = (): void => {
    forks += 1;
    pids.push(cluster.fork().process.pid ?? 0);
  };
  cluster.on("exit", (worker, code, signal) => {
    console.log(`worker exit: code ${code}, signal ${signal}, ` +
      `exitedAfterDisconnect ${worker.exitedAfterDisconnect}`);
    if (restarting && !worker.exitedAfterDisconnect) fork();
  });
  let listening = 0;
  cluster.on("listening", (_worker, address) => {
    if (++listening !== 2) return;
    console.log(`pids ${pids.join(" ")}`);
    console.log(`ready ${address.port}`);
  });
  fork();
  fork();
  if (kind !== "naive") {
    process.once("SIGTERM", async () => {
      if (kind !== "no-stop" && kind !== "disconnect-on") restarting = false;
      const workers = Object.values(cluster.workers ?? {}) as Worker[];
      const gone = workers.map((worker) => once(worker, "exit"));
      for (const worker of workers) {
        if (kind.startsWith("disconnect")) worker.disconnect();
        else worker.process.kill("SIGTERM");
      }
      const late = setTimeout(() => {
        for (const worker of workers) worker.process.kill("SIGKILL");
      }, 2000);
      await Promise.all(gone);
      clearTimeout(late);
      await sleep(100);
      const left = Object.keys(cluster.workers ?? {}).length;
      console.log(`forks ${forks}, workers left ${left}`);
      process.exit(0);
    });
  }
} else {
  const upload = async (port: number, stopPrimary: () => void): Promise<string> => {
    const req = http.request({ port, host: "127.0.0.1", method: "POST", agent: false });
    const result = new Promise<string>((resolve) => {
      req.on("error", (err) => resolve(`error ${(err as NodeJS.ErrnoException).code}`));
      req.on("response", (res) => {
        let body = "";
        res.setEncoding("utf8");
        res.on("data", (chunk: string) => { body += chunk; });
        res.on("end", () => resolve(`${res.statusCode} "${body}"`));
      });
    });
    req.write("part one;");
    await sleep(100);
    stopPrimary();
    await sleep(300);
    req.end("part two");
    return result;
  };
  for (const name of ["naive", "signal", "disconnect", "no-stop", "disconnect-on"]) {
    console.log(`kind ${name}`);
    const args = [process.argv[1] ?? "", "primary", name];
    const child = spawn(process.execPath, args, { stdio: ["ignore", "pipe", "inherit"] });
    const killer = setTimeout(() => child.kill("SIGKILL"), 10_000);
    let pids: number[] = [];
    let result: Promise<string> = Promise.resolve("never started");
    let started = 0;
    for await (const line of createInterface({ input: child.stdout })) {
      if (line.startsWith("pids ")) pids = line.slice(5).split(" ").map(Number);
      else if (line.startsWith("ready ")) {
        result = upload(Number(line.slice(6)), () => {
          started = performance.now();
          child.kill("SIGTERM");
        });
      } else console.log(`  ${line}`);
    }
    const [code, signal] = await once(child, "close");
    clearTimeout(killer);
    console.error(`${name} stop took ${Math.round(performance.now() - started)} ms`);
    console.log(`  upload: ${await result}`);
    console.log(`  primary exit: code ${code}, signal ${signal}`);
    for (let i = 0; i < 20 && pids.some(alive); i++) await sleep(100);
    console.log(`  original workers alive: ${pids.filter(alive).length}`);
    for (const pid of pids) if (alive(pid)) process.kill(pid, "SIGKILL");
  }
}
