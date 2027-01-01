// file: examples/5.2/broken/wrong-typed.mts
import express from "express";
import * as z from "zod";
import { validate } from "../validate-cut.mts";

const list = { query: z.object({ limit: z.int().default(20) }) };
const router = express.Router();
router.get("/orders", validate(list), (req, res) => {
  const wrongName = req.query.limt; // a typo in the key
  const wrongType: string = req.query.limit; // limit is a number
  res.json({ wrongName, wrongType });
});
export { router };
