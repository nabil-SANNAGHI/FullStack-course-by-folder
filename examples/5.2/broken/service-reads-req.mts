// file: examples/5.2/broken/service-reads-req.mts
// The structural mistake: a service that reads the request. Testing its rule now means
// building a request. The fix takes the value the rule needs.
import type { Request } from "express";
import { AppError } from "../layers/app-error-cut.mts";

function brokenList(req: Request): string {
  const limit = Number(req.query.limit);
  if (limit > 100) throw new AppError("INVALID_INPUT", "limit above 100");
  return `limit ${limit}`;
}

function list(limit: number): string {
  if (limit > 100) throw new AppError("INVALID_INPUT", "limit above 100");
  return `limit ${limit}`;
}

function attempt(label: string, run: () => string): void {
  try {
    console.log(`${label}: ${run()}`);
  } catch (error) {
    const name = error instanceof Error ? error.name : "thrown";
    console.log(`${label}: ${name}: ${error instanceof Error ? error.message : error}`);
  }
}

attempt("takes req, given {}", () => brokenList({} as Request));
attempt("takes req, given a fake", () =>
  brokenList({ query: { limit: "500" } } as unknown as Request));
attempt("takes a number, given 500", () => list(500));
