// file: examples/5.1/exercises/ex-port/files-router.mts
// Exercise 3 (Sections 5.1.6, 5.1.8, 5.1.9): this router file is written for Express 4;
// under Express 5 it throws when it is built. Port it so that: GET /files/a/b answers
// {"path":"a/b","text":...} (text from load); GET /orders and GET /orders/PO-1 answer
// {"ref":null} and {"ref":"PO-1"}; POST /orders answers 201 and {"created":true}; a
// load that rejects, even with no value, answers 500. Express 5 needs no wrapper.
import express from "express";
import type { NextFunction, Request, Response } from "express";

type Handler = (req: Request, res: Response) => Promise<void>;
// Express 4 accepted res.send(status, body); the types of Express 5 do not.
type Send4 = { send(status: number, body: unknown): void };

const wrap = (fn: Handler) => (req: Request, res: Response, next: NextFunction) => {
  fn(req, res).catch(next);
};

export function filesRouter(load: (path: string) => Promise<string>): express.Router {
  const router = express.Router();
  router.get("/files/*", wrap(async (req, res) => {
    const path = String(req.params["0"]);
    res.json({ path, text: await load(path) });
  }));
  router.get("/orders/:ref?", (req, res) => {
    const params: Record<string, string | undefined> = req.params;
    res.json({ ref: params["ref"] ?? null });
  });
  router.post("/orders", (_req, res) => {
    (res as unknown as Send4).send(201, { created: true });
  });
  return router;
}
