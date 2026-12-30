// file: examples/5.2/solutions/ex-collect/collect-validate.mts
// Solution of exercise 5 (Sections 5.2.5, 5.2.11): two passes. The first only parses
// and keeps what it found, in a fixed order; the second, reached only when nothing
// failed, writes the parsed values back. The error takes the first failing place's
// `where` and code and every failing place's issues, so a client fixes all at once.
import type { RequestHandler } from "express";
import type * as z from "zod";
import { RequestValidationError } from "../../exercises/lab.mts";
import type { Schemas, Where } from "../../exercises/lab.mts";

const PLACES = ["params", "query", "body"] as const;
const DEFAULT_CODES = {
  params: "INVALID_PARAMS",
  query: "INVALID_QUERY",
  body: "INVALID_BODY",
} as const;

export function validateAll(
  schemas: Schemas,
  codes: Partial<Record<Where, string>> = {},
): RequestHandler {
  return (req, _res, next) => {
    const parsed: [Where, unknown][] = [];
    const failed: { where: Where; issues: readonly z.core.$ZodIssue[] }[] = [];
    for (const where of PLACES) {
      const schema = schemas[where];
      if (schema === undefined) continue;
      const result = schema.safeParse(req[where]);
      if (result.success) parsed.push([where, result.data]);
      else failed.push({ where, issues: result.error.issues });
    }
    const first = failed[0];
    if (first !== undefined) {
      const code = codes[first.where] ?? DEFAULT_CODES[first.where];
      const issues = failed.flatMap((place) => place.issues);
      return next(new RequestValidationError(first.where, code, issues));
    }
    for (const [where, data] of parsed) {
      if (where === "query") {
        Object.defineProperty(req, "query", {
          value: data,
          configurable: true,
          enumerable: true,
        });
      } else {
        req[where] = data as never;
      }
    }
    next();
  };
}
