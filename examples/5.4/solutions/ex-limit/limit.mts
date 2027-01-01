// file: examples/5.4/solutions/ex-limit/limit.mts
// Solution of examples/5.4/exercises/ex-limit/limit.mts.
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

export const inputs = ["", "5", "0", "101", "abc", "007"];

export const answers: Record<string, { pipe: string; schema: string }> = {
  "": { pipe: "200:20", schema: "200:20" },
  "5": { pipe: "200:5", schema: "200:5" },
  "0": { pipe: "200:0", schema: "400" },
  "101": { pipe: "200:101", schema: "400" },
  "abc": { pipe: "400", schema: "400" },
  "007": { pipe: "200:7", schema: "200:7" },
};

export const choice: "pipe" | "schema" = "schema";
export const why = "ParseIntPipe checks only that the text is an integer, so 0 and 101 "
  + "pass; the schema also enforces the 1 to 100 range, and states the default once.";
