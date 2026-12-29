// file: examples/5.2/broken/stub-lies.test.mts
// A handler that forgets `return` after the 404. A loose stub passes it; a real response
// throws on a header set after the answer. The strict stub and the fixed handler
// catch it.
import assert from "node:assert/strict";
import { test } from "node:test";
import express from "express";
import type { ErrorRequestHandler, Request, Response } from "express";
import { memoryRepository } from "../compose/repository.mts";
import { stubReq, stubRes } from "../testing/stubs.mts";
import { withApp } from "../testing/with-app.mts";

const repository = memoryRepository();
type Show = (req: Request<{ ref: string }>, res: Response) => void;

const broken: Show = (req, res) => {
  const order = repository.find(req.params.ref);
  if (order === undefined) res.status(404).json({ error: { code: "NOT_FOUND" } });
  res.set("cache-control", "no-store").json(order);
};
const fixed: Show = (req, res) => {
  const order = repository.find(req.params.ref);
  if (order === undefined) {
    return void res.status(404).json({ error: { code: "NOT_FOUND" } });
  }
  res.set("cache-control", "no-store").json(order);
};

async function answer(t: Parameters<typeof withApp>[0], show: Show) {
  const thrown: string[] = [];
  const app = express();
  app.get("/orders/:ref", show);
  const edge: ErrorRequestHandler = (err: { code?: string }, _req, res, _next) => {
    thrown.push(err.code ?? "none");
    res.destroy();
  };
  app.use(edge);
  const res = await fetch(`${await withApp(t, app)}/orders/B-9`);
  return { status: res.status, thrown };
}

const missing = () => stubReq({ params: { ref: "B-9" } });

test("loose stub: broken handler answers 404", () => {
  const { res, rec } = stubRes();
  broken(missing() as Request<{ ref: string }>, res);
  assert.equal(rec.bodies[0] !== undefined, true);
  assert.equal(rec.status, 404);
});

test("strict stub: broken handler answers once", () => {
  const { res } = stubRes(true);
  assert.doesNotThrow(() => broken(missing() as Request<{ ref: string }>, res));
});

test("server: broken handler raises no error", async (t) => {
  assert.deepEqual(await answer(t, broken), { status: 404, thrown: [] });
});

test("strict stub: fixed handler answers once", () => {
  const { res, rec } = stubRes(true);
  fixed(missing() as Request<{ ref: string }>, res);
  assert.equal(rec.status, 404);
});

test("server: fixed handler raises no error", async (t) => {
  assert.deepEqual(await answer(t, fixed), { status: 404, thrown: [] });
});
