// file: examples/5.2/quiz/quiz.mts
// The 5.2.15 quiz: one program, one line of output for each of the nine items.
// Usage (repository root): node examples/5.2/quiz/quiz.mts
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import express from "express";
import type { Express, Request, Response } from "express";
import * as z from "zod";
import { validate } from "../validate-cut.mts";

async function run(app: Express, path: string): Promise<[number, string]> {
  const server = app.listen(0, "127.0.0.1");
  try {
    await once(server, "listening");
    const { port } = server.address() as AddressInfo;
    const res = await fetch(`http://127.0.0.1:${port}${path}`, {
      signal: AbortSignal.timeout(2_000),
    });
    return [res.status, await res.text()];
  } finally {
    server.closeAllConnections();
    server.close();
    await once(server, "close");
  }
}
const quiet = (app: Express): Express => app.set("env", "test");
const failing = (make: () => unknown) => (): never => {
  throw make();
};

// 1: which handler answers
const one = quiet(express());
one.get("/x", failing(() => new Error("boom")));
one.use(((err: Error, _req: Request, res: Response) => {
  res.send(`three ${err.message}`);
}) as never);
one.use((err: Error, _req: Request, res: Response, _next: unknown) => {
  res.send(`four ${err.message}`);
});
console.log("1", (await run(one, "/x"))[1]);

// 2 and 3: the default final handler
const two = quiet(express());
two.get("/x", failing(() => Object.assign(new Error("weird"), { status: 200 })));
console.log("2", (await run(two, "/x"))[0]);
const three = quiet(express());
three.get("/x", failing(() => null));
console.log("3", (await run(three, "/x"))[0]);

// 4: a repeated key
const four = express();
four.get("/x", (req: Request, res: Response) => {
  res.json(req.query.a);
});
console.log("4", (await run(four, "/x?a=1&a=2"))[1]);

// 5: coerce
console.log("5", z.coerce.number().parse("0x10"));

// 6: the query after validate
const six = express();
const limit = z.string().regex(/^\d{1,3}$/).transform(Number).pipe(z.int()).default(20);
six.get("/x", validate({ query: z.object({ limit }) }), (req, res) => {
  res.send(typeof req.query.limit);
});
console.log("6", (await run(six, "/x?limit=5"))[1]);

// 7 and 8: case and a prefix
const orders = () => {
  const router = express.Router();
  router.get("/orders", (_req: Request, res: Response) => {
    res.send("orders");
  });
  return router;
};
const without = express().use("/v1", orders());
const withSetting = express().enable("case sensitive routing").use("/v1", orders());
const a = (await run(without, "/V1/orders"))[0];
const b = (await run(withSetting, "/V1/orders"))[0];
console.log(`7 without ${a}, with ${b}`);
console.log("8", (await run(express().use("v1", orders()), "/v1/orders"))[0]);

// 9: a stub response
function stub(strict: boolean) {
  const sent: number[] = [];
  let code = 200;
  const res = {
    status(value: number) {
      code = value;
      return res;
    },
    json() {
      if (strict && sent.length > 0) throw new Error("ERR_HTTP_HEADERS_SENT");
      sent.push(code);
    },
  };
  return { res, sent };
}
const forgot = (res: ReturnType<typeof stub>["res"]) => {
  res.status(404).json();
  res.status(200).json(); // the missing `return` is above this line
};
const loose = stub(false);
forgot(loose.res);
const strict = stub(true);
let caught = "nothing";
try {
  forgot(strict.res);
} catch (error) {
  caught = (error as Error).message;
}
console.log(`9 loose ${loose.sent.join(",")}; strict ${caught}`);
