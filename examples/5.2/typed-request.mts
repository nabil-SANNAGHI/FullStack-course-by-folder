// file: examples/5.2/typed-request.mts
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import express from "express";
import type { Request, Response } from "express";
import * as z from "zod";
import { errorLayer } from "./handle-error-cut.mts";
import { validate } from "./validate-cut.mts";

const list = {
  query: z.object({
    limit: z.string().regex(/^\d{1,3}$/).transform(Number)
      .pipe(z.int().min(1).max(100)).default(20),
    cursor: z.string().optional(),
  }),
};
type Query = z.output<typeof list.query>;
type ListReq = Request<Record<string, string>, unknown, unknown, Query>;

const app = express();
app.get("/orders", validate(list), (req, res) => {
  const limit: number = req.query.limit; // a number, not string | ParsedQs | ...
  const cursor: string | undefined = req.query.cursor;
  // @ts-expect-error `nope` is not in the query schema
  void req.query.nope;
  res.json({ limit, plusOne: limit + 1, cursor });
});
// A handler written apart takes the same four arguments, spelled out.
function named(req: ListReq, res: Response): void {
  res.json({ limit: req.query.limit });
}
app.get("/named", validate(list), named);
app.get("/untyped", (req, res) => {
  // @ts-expect-error without validate() the value is string | string[] | ParsedQs ...
  const limit: number = req.query.limit;
  res.json({ limit, type: typeof limit });
});

app.use(errorLayer(() => undefined));
const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const { port } = server.address() as AddressInfo;
try {
  const paths = ["/orders", "/orders?limit=7", "/named?limit=3", "/untyped?limit=4"];
  for (const path of paths) {
    const res = await fetch(`http://127.0.0.1:${port}${path}`);
    console.log(path.padEnd(18), res.status, await res.text());
  }
} finally {
  server.close();
  await once(server, "close");
}
