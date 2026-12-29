// file: examples/5.2/error-arity.mts
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import express from "express";
import type { Express, Request, Response, NextFunction } from "express";

type Handler = (...args: never[]) => unknown;

const answer = (err: unknown, res: Response): void => {
  res.status(500).json({ handled: err instanceof Error ? err.message : String(err) });
};
const four = (err: unknown, _req: Request, res: Response, _next: NextFunction) =>
  answer(err, res);
const three = (err: unknown, _req: Request, res: Response) => answer(err, res);
const withDefault = (
  err: unknown, _req: Request, res: Response, _next: NextFunction | undefined = undefined,
) => answer(err, res);
const rest = (...args: [unknown, Request, Response, NextFunction]) =>
  answer(args[0], args[2]);

function build(handler: Handler, before: boolean): Express {
  const app = express();
  if (before) app.use(handler as never);
  app.get("/ok", (_req: Request, res: Response) => void res.send("ok"));
  app.get("/throw", () => {
    throw new Error("boom");
  });
  if (!before) app.use(handler as never);
  return app;
}

const cases: [string, Handler, boolean][] = [
  ["four parameters, last", four, false],
  ["three parameters, last", three, false],
  ["default on the fourth", withDefault, false],
  ["rest parameters", rest, false],
  ["four parameters, first", four, true],
];

for (const [label, handler, before] of cases) {
  const server = build(handler, before).listen(0, "127.0.0.1");
  await once(server, "listening");
  const { port } = server.address() as AddressInfo;
  const ok = await fetch(`http://127.0.0.1:${port}/ok`);
  const bad = await fetch(`http://127.0.0.1:${port}/throw`);
  const kind = bad.headers.get("content-type")?.split(";")[0];
  const page = await bad.text();
  const leaks = kind === "text/html" && page.includes("&nbsp; &nbsp;at ");
  const stack = leaks ? " + stack" : "";
  console.log(`${label.padEnd(24)} length ${handler.length}  /ok ${ok.status}  ` +
    `/throw ${bad.status} ${kind}${stack}`);
  server.close();
  await once(server, "close");
}
