// file: examples/5.1/layer-peek.mts
import express from "express";
import type { Request, Response } from "express";

type Peek = {
  name: string;
  rawPath?: string;
  regexp?: unknown;
  route?: { path: string; stack: { name: string; method?: string }[] };
};

const getOrder = (_req: Request, res: Response) => {
  res.end();
};
const app = express();
app.use(express.json());
app.use("/v1", express.Router());
app.get("/orders/:ref", getOrder);

const stack = app.router.stack as unknown as Peek[];
for (const layer of stack) {
  const route = layer.route
    ? `route ${layer.route.path} [${layer.route.stack
      .map((inner) => `${inner.name} ${inner.method}`).join(", ")}]`
    : "no route";
  console.log(`${layer.name}: rawPath ${layer.rawPath}, ${route},`,
    `regexp ${typeof layer.regexp}`);
}
