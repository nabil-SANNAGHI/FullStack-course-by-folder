// file: examples/5.1/headers-sent.mts
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import express from "express";
import type { NextFunction, Request, Response } from "express";

const events: string[] = [];
const wait = async (done: () => boolean) => {
  for (let i = 0; i < 20 && !done(); i++) {
    await new Promise((resolve) => setTimeout(resolve, 50)); // bounded: 1 s
  }
  await new Promise((resolve) => setTimeout(resolve, 100)); // room for a late event
};
const app = express();
app.set("env", "test"); // keeps the final handler from logging the stack
app.use((_req: Request, res: Response, next: NextFunction) => {
  res.on("finish", () => events.push("res finish"));
  res.on("close", () => events.push("res close"));
  next();
});
app.get("/twice", (_req: Request, res: Response) => {
  res.json({ n: 1 });
  try {
    res.json({ n: 2 });
  } catch (error) {
    events.push(`second res.json threw ${(error as NodeJS.ErrnoException).code}`);
  }
});
app.get("/late", (_req: Request, res: Response, next: NextFunction) => {
  res.write("partial");
  next(new Error("after write"));
});

const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const { port } = server.address() as AddressInfo;
try {
  for (const path of ["/twice", "/late"]) {
    events.length = 0;
    try {
      const res = await fetch(`http://127.0.0.1:${port}${path}`);
      console.log(path, "client:", res.status, await res.text());
    } catch (error) {
      console.log(path, "client failed:", ((error as Error).cause as Error).message);
    }
    await wait(() => events.includes("res close"));
    console.log("  events:", events.join(", "));
  }
} finally {
  server.closeAllConnections();
  server.close();
  await once(server, "close");
}
