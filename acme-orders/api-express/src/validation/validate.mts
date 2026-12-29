// file: acme-orders/api-express/src/validation/validate.mts
// validate({ params, query, body }): one Zod schema per place, checked in that order.
// The first failure goes to the error layer as a 400; on success the parsed values
// replace the raw ones, and the Request type arguments are the schemas' outputs, so
// a handler after it reads typed values (Section 5.2.5).
import type { RequestHandler } from "express";
import * as z from "zod";
import { HttpError } from "../../../server/src/http/body.mts";
import { formatIssues } from "./issues.mts";

export type Where = "params" | "query" | "body";
export interface Schemas {
  params?: z.ZodType;
  query?: z.ZodType;
  body?: z.ZodType;
}
type P<S extends Schemas> = S["params"] extends z.ZodType
  ? z.output<S["params"]>
  : Record<string, string>;
type Q<S extends Schemas> = S["query"] extends z.ZodType
  ? z.output<S["query"]>
  : Record<string, unknown>;
type B<S extends Schemas> = S["body"] extends z.ZodType
  ? z.output<S["body"]>
  : unknown;

export class RequestValidationError extends HttpError {
  readonly where: Where;
  constructor(where: Where, code: string, issues: readonly z.core.$ZodIssue[]) {
    super(400, code, formatIssues(issues));
    this.where = where;
  }
}

const DEFAULT_CODES = {
  params: "INVALID_PARAMS",
  query: "INVALID_QUERY",
  body: "INVALID_BODY",
} as const;

export function validate<const S extends Schemas>(
  schemas: S,
  codes: Partial<Record<Where, string>> = {},
): RequestHandler<P<S>, unknown, B<S>, Q<S>> {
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
        // req.query is a getter: assignment throws (Section 5.2.4).
        Object.defineProperty(req, "query", {
          value: result.data,
          configurable: true,
          enumerable: true,
        });
      } else {
        req[where] = result.data as never; // params and body are plain properties
      }
    }
    next();
  };
}
