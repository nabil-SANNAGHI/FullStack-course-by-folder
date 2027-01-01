// file: examples/5.1/solutions/ex-port/files-router.mts
// Solution of exercise 3 (Sections 5.1.6, 5.1.8, 5.1.9): `/files/*splat` (an array),
// `/orders{/:ref}`, status then body, and no wrapper: Express 5 sends a rejection to
// next(err), even one with no value.
import express from "express";

export function filesRouter(load: (path: string) => Promise<string>): express.Router {
  const router = express.Router();
  router.get("/files/*splat", async (req, res) => {
    const path = (req.params["splat"] as unknown as string[]).join("/");
    res.json({ path, text: await load(path) });
  });
  router.get("/orders{/:ref}", (req, res) => {
    res.json({ ref: req.params["ref"] ?? null });
  });
  router.post("/orders", (_req, res) => {
    res.status(201).json({ created: true });
  });
  return router;
}
