// file: examples/5.2/validate-cut.mts
// A CUT COPY of the lab's validate(): one Zod schema per place, the parsed values put
// back on the request, a failure sent to the error layer as an HttpError (400).
import type { RequestHandler } from "express";
import * as z from "zod";
import { HttpError } from "./handle-error-cut.mts";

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
  constructor(where: Where, code: string, message: string) {
    super(400, code, message);
    this.where = where;
  }
}

export function formatIssues(issues: readonly z.core.$ZodIssue[]): string {
  return issues
    .map(({ path, message }) =>
      path.length === 0 ? message : `${path.map(String).join(".")}: ${message}`)
    .join("; ");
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
    const places: Where[] = ["params", "query", "body"];
    for (const where of places) {
      const schema = schemas[where];
      if (schema === undefined) continue;
      const result = schema.safeParse(req[where]);
      if (!result.success) {
        const code = codes[where] ?? DEFAULT_CODES[where];
        const text = formatIssues(result.error.issues);
        return next(new RequestValidationError(where, code, text));
      }
      if (where === "query") {
        // req.query is a getter in Express 5 (Section 5.2.4): assignment throws.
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
