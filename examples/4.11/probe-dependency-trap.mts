// file: examples/4.11/probe-dependency-trap.mts
// A stub supervisor probes a child server whose "database" is down, 12 rounds, and
// restarts the child after 3 failures in a row. Mode "trap": /livez asks the database.
// Mode "split": /livez asks nothing and /readyz asks the database. Run with no
// argument for both modes; `server <mode>` is the child.
import { spawn, type ChildProcess } from "node:child_process";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { createInterface } from "node:readline";
import { setTimeout as sleep } from "node:timers/promises";

const checkDatabase = async (): Promise<void> => {
  throw new Error("database down");
};

if (process.argv[2] === "server") {
  const mode = process.argv[3];
  const server = http.createServer(async (req, res) => {
    let status = 200;
    try {
      if (req.url === "/livez" && mode === "trap") await checkDatabase();
      if (req.url === "/readyz" && mode === "split") await checkDatabase();
    } catch {
      status = mode === "trap" ? 500 : 503;
    }
    res.writeHead(status).end();
  });
  server.listen(0, "127.0.0.1", () => {
    console.log(`ready ${(server.address() as AddressInfo).port}`);
  });
} else {
  const start = async (mode: string): Promise<{ child: ChildProcess; port: number }> => {
    const args = [process.argv[1] ?? "", "server", mode];
    const child = spawn(process.execPath, args, { stdio: ["ignore", "pipe", "inherit"] });
    for await (const line of createInterface({ input: child.stdout ?? process.stdin })) {
      if (line.startsWith("ready ")) return { child, port: Number(line.slice(6)) };
    }
    throw new Error("child ended before it was ready");
  };
  const stop = async (child: ChildProcess): Promise<void> => {
    const closed = new Promise((resolve) => child.once("close", resolve));
    child.kill("SIGKILL");
    await closed;
  };
  const status = async (port: number, path: string): Promise<number> => {
    const url = `http://127.0.0.1:${port}${path}`;
    return (await fetch(url, { signal: AbortSignal.timeout(1000) })).status;
  };
  for (const mode of ["trap", "split"]) {
    let { child, port } = await start(mode);
    let failures = 0;
    let restarts = 0;
    let inRotation = true;
    for (let round = 0; round < 12; round++) {
      failures = (await status(port, "/livez")) === 200 ? 0 : failures + 1;
      inRotation = (await status(port, "/readyz")) === 200;
      if (failures === 3) {
        await stop(child);
        ({ child, port } = await start(mode));
        failures = 0;
        restarts += 1;
      }
      await sleep(20);
    }
    await stop(child);
    console.log(`${mode}: restarts ${restarts}, in rotation ${inRotation}`);
  }
}
