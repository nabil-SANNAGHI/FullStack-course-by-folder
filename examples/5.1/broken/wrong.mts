// file: examples/5.1/broken/wrong.mts
import express from "express";

const router = express.Router();
router.get("/orders/:ref", (req, res) => {
  res.json(req.params.nope); // the path has no :nope
});
router.get("/files/*splat", (req, res) => {
  const parts: string = req.params.splat; // a splat parameter is string[]
  res.json({ parts });
});
export { router };
