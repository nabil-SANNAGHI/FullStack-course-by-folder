// file: examples/5.2/exercises/ex-collect/collect-validate.mts
// Exercise 5 (Sections 5.2.5, 5.2.11): validateAll(schemas, codes) is the lab's
// validate with one change. It checks all three places, always in the order params,
// query, body (whatever the order of the keys in `schemas`), and a failure is ONE
// RequestValidationError: `where` and `code` of the first place that failed (codes
// as in validate), and a message with the issues of every place that failed, in that
// order. When anything fails no value is replaced; when all pass, they all are.
// Today it stops at the first failing place, and a place checked before it is
// already replaced.
import type { RequestHandler } from "express";
import { RequestValidationError } from "../lab.mts";
import type { Schemas, Where } from "../lab.mts";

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
    for (const where of ["params", "query", "body"] as const) {
      const schema = schemas[where];
      if (schema === undefined) continue;
      const result = schema.safeParse(req[where]);
      if (!result.success) {
        const code = codes[where] ?? DEFAULT_CODES[where];
        return next(new RequestValidationError(where, code, result.error.issues));
      }
      if (where === "query") {
        Object.defineProperty(req, "query", {
          value: result.data,
          configurable: true,
          enumerable: true,
        });
      } else {
        req[where] = result.data as never;
      }
    }
    next();
  };
}
