// file: examples/5.1/quiz/quiz.mts
// The 5.1.15 quiz: one app, one line of output for each of the nine items.
// Usage (repository root): node examples/5.1/quiz/quiz.mts
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import express from "express";
import type { NextFunction, Request, Response } from "express";

const trail: string[] = [];
const note = (name: string) => (req: Request, _res: Response, next: NextFunction) => {
  trail.push(`${name} ${req.url}`);
  next();
};
const app = express();

// 1: the trail of GET /m/x
const sub = express.Router();
app.use(note("a"));
app.use("/m", note("b"));
app.get("/m/x", note("c"), (_req: Request, res: Response) => {
  res.send("end");
});

// 2: which paths register
const paths = ["/files/*", "/files/*rest", "/ref/:id?", "/ref{/:id}"];
const tried = paths.map((path) => {
  try {
    sub.get(path, () => undefined);
    return `${path} yes`;
  } catch {
    return `${path} no`;
  }
});

// 3, 4, 5, 8
app.get("/f/*splat", (req: Request, res: Response) => {
  res.json(req.params);
});
app.get("/old", (_req: Request, res: Response) => {
  (res as unknown as { send: (...args: unknown[]) => void }).send(201, "x");
});
app.post("/body", express.json(), (req: Request, res: Response) => {
  res.json({ body: typeof req.body });
});
app.get("/only-get", (_req: Request, res: Response) => {
  res.send("hello");
});

// 6: next("route")
app.get(
  "/r",
  (_req: Request, _res: Response, next: NextFunction) => next("route"),
  (_req: Request, res: Response) => {
    res.send("same route");
  },
);
app.get("/r", (_req: Request, res: Response) => {
  res.send("next route");
});

// 7: a route table
const table = express.Router();
table.route("/a").get(() => undefined).post(() => undefined);
table.get("/b", () => undefined);

// 9: which layer runs after next(err)
app.get(
  "/e",
  (_req: Request, _res: Response, next: NextFunction) => {
    trail.push("m1");
    next(new Error("boom"));
  },
  (_req: Request, _res: Response, next: NextFunction) => {
    trail.push("m2");
    next();
  },
);
app.use((error: Error, _req: Request, res: Response, _next: NextFunction) => {
  trail.push(`e1 ${error.message}`);
  res.status(500).send("handled");
});

const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
const ask = (path: string, init: RequestInit = {}) =>
  fetch(base + path, { ...init, signal: AbortSignal.timeout(2_000) });

trail.length = 0;
await (await ask("/m/x")).text();
console.log(`1 ${trail.join(" | ")}`);
console.log(`2 ${tried.join(", ")}`);
console.log("3", await (await ask("/f/a/b")).text());
const old = await ask("/old");
console.log(`4 ${old.status} ${await old.text()}`);
const post = await ask("/body", {
  method: "POST",
  headers: { "content-type": "text/plain" },
  body: "a=1",
});
console.log("5", await post.text());
console.log("6", await (await ask("/r")).text());
type Entry = { path: string; methods?: string[] };
const lister = table as unknown as { listRoutes: () => Entry[] };
const rows = lister.listRoutes().map((e) => `${(e.methods ?? []).join(",")} ${e.path}`);
console.log(`7 ${rows.join(" | ")}`);
const head = await ask("/only-get", { method: "HEAD" });
console.log(`8 HEAD ${head.status}, body bytes ${(await head.text()).length}`);
trail.length = 0;
const failed = await ask("/e");
console.log(`9 ${failed.status} ${trail.join(" | ")}`);
server.closeAllConnections();
server.close();
