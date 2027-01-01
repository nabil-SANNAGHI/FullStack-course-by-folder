// file: examples/5.2/exercises/ex-stack/stack.mts
// Exercise 1 (Sections 5.2.2, 5.2.13): predict, then fix. Read given.mts: it has two
// handlers that look like error handlers. Set `prediction` to what answers GET /boom:
// "early", "three" or "default" (the final handler Express adds). Then make
// buildFixed() answer GET /boom with 500 and {"error":{"code":"INTERNAL"}}, and
// GET /ok with 200 {"ok":true}. Today the prediction is empty and buildFixed() is the
// given stack.
import type { Express } from "express";
import { buildGiven } from "./given.mts";

export const prediction: string = "";

export function buildFixed(): Express {
  return buildGiven([]);
}
