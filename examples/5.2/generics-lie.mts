// file: examples/5.2/generics-lie.mts
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import express from "express";
import type { Request, Response } from "express";
import * as z from "zod";
import { errorLayer } from "./handle-error-cut.mts";
import { validate } from "./validate-cut.mts";

type Qty = { qty: number };
const app = express();
app.use(express.json());
// The type argument says "qty is a number". Nothing checks it.
app.post("/lie", (req: Request<Record<string, string>, unknown, Qty>, res: Response) => {
  const { qty } = req.body;
  res.json({ type: typeof qty, plusOne: qty + 1 });
});
// The same claim, made true by validate() (Section 5.2.5).
app.post("/checked", validate({ body: z.object({ qty: z.int("not an integer") }) }),
  (req, res) => {
    res.json({ type: typeof req.body.qty, plusOne: req.body.qty + 1 });
  });
app.use(errorLayer(() => undefined));

const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const { port } = server.address() as AddressInfo;
try {
  for (const path of ["/lie", "/checked"]) {
    for (const body of ['{"qty":2}', '{"qty":"2"}']) {
      const res = await fetch(`http://127.0.0.1:${port}${path}`, {
        method: "POST",
        body,
        headers: { "content-type": "application/json" },
      });
      const text = await res.text();
      const { error } = JSON.parse(text) as { error?: { message: string } };
      console.log(`${path} ${body}`.padEnd(18), res.status, error?.message ?? text);
    }
  }
} finally {
  server.close();
  await once(server, "close");
}
