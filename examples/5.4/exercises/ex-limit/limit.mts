// file: examples/5.4/exercises/ex-limit/limit.mts
// Exercise: ParseIntPipe with DefaultValuePipe against a Zod limit (Sections 5.4.7,
// 5.4.9).
import { Controller, DefaultValuePipe, Get, ParseIntPipe, Query,
  StandardSchemaValidationPipe } from "@nestjs/common";
import * as z from "zod";

const page = z.object({ limit: z.coerce.number().int().min(1).max(100).default(20) });

@Controller("orders")
export class Orders {
  @Get("pipe")
  pipe(@Query("limit", new DefaultValuePipe(20), ParseIntPipe) limit: number): unknown {
    return { limit };
  }
  @Get("schema")
  schema(@Query({ schema: page, pipes: [StandardSchemaValidationPipe] })
    query: { limit: number }): unknown {
    return { limit: query.limit };
  }
}

// The six inputs: "" means the key is absent.
export const inputs = ["", "5", "0", "101", "abc", "007"];

// 1. Predict, without running: per input, the answer of each route, written "200:<limit>"
//    or "400". Example: { "5": { pipe: "200:5", schema: "200:5" }, ... }
export const answers: Record<string, { pipe: string; schema: string }> = {};

// 2. Choose a route for a public list endpoint, and say why in one sentence.
export const choice: "pipe" | "schema" = "pipe";
export const why = "";
