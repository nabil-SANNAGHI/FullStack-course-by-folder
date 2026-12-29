// file: examples/5.2/final-handler.mts
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import express from "express";
import type { ErrorRequestHandler, NextFunction, Request } from "express";

const stderr: string[] = [];
console.error = (value: unknown) => void stderr.push(String(value).split("\n")[0] ?? "");

const app = express();
const fail = (name: string, make: () => unknown) =>
  app.get(`/${name}`, () => {
    throw make();
  });
fail("plain", () => new Error("secret detail"));
fail("status503", () => Object.assign(new Error("later"), { statusCode: 503 }));
fail("status200", () => Object.assign(new Error("weird"), { status: 200 }));
fail("string", () => "a string");
fail("null", () => null);
app.get("/inside", (_req: Request, _res, next: NextFunction) => next(new Error("first")));
const broken: ErrorRequestHandler = (_err: unknown, _req, _res, _next) => {
  throw new Error("the handler itself threw");
};
app.use("/inside", broken);

const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const { port } = server.address() as AddressInfo;
console.log(`NODE_ENV=${process.env.NODE_ENV ?? "(unset)"}`);
for (const name of ["plain", "status503", "status200", "string", "null", "inside"]) {
  const res = await fetch(`http://127.0.0.1:${port}/${name}`);
  const page = await res.text();
  const first = /<pre>(.*?)(<br>|<\/pre>)/.exec(page)?.[1] ?? "";
  const nosniff = res.headers.get("x-content-type-options");
  console.log(`${name.padEnd(9)} ${res.status} ${first} ${nosniff}`);
}
console.log(`console.error saw: ${stderr.slice(0, 4).join(" | ")}`);
server.close();
await once(server, "close");
