// file: examples/5.2/callback-throw.mts
import { spawnSync } from "node:child_process";
import { writeSync } from "node:fs";
import http from "node:http";
import type { AddressInfo } from "node:net";
import express from "express";
import type { Request, Response } from "express";
import { createLogger } from "../../acme-orders/server/src/log/logger.mts";
import { installProcessHandlers } from
  "../../acme-orders/server/src/process-handlers.mts";

const path = process.argv[2];
if (path === undefined) {
  for (const route of ["/timer", "/forgotten"]) {
    const child = spawnSync(process.execPath, [process.argv[1] ?? "", route], {
      encoding: "utf8",
      timeout: 10_000,
    });
    console.log(`== ${route}`);
    process.stdout.write(child.stdout);
    console.log(`exit ${child.status}`);
  }
} else {
  const sink = (line: string) => {
    const { msg, origin } = JSON.parse(line) as { msg: string; origin: string };
    writeSync(1, `${msg} origin=${origin}\n`);
  };
  installProcessHandlers({ log: createLogger({ sink }) });
  const app = express();
  app.get("/timer", (_req: Request, res: Response) => {
    setTimeout(() => {
      throw new Error("in a timer");
    }, 10);
    res.send("sent");
  });
  app.get("/forgotten", (_req: Request, res: Response) => {
    void Promise.reject(new Error("a forgotten promise"));
    res.send("sent");
  });
  const server = http.createServer(app).listen(0, "127.0.0.1", async () => {
    const { port } = server.address() as AddressInfo;
    const res = await fetch(`http://127.0.0.1:${port}${path}`);
    console.log(`client got ${res.status} ${await res.text()}`);
  });
}
