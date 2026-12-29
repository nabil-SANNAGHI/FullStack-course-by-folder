// file: examples/5.1/exercises/ex-json/require-json.mts
// Exercise 2 (Section 5.1.7): requireJson, a middleware. A request that carries a body
// whose Content-Type is not JSON (application/json, any case or charset, or a
// +json type) is answered 415 with the body {"error":"UNSUPPORTED_MEDIA_TYPE"} and
// next is not called. A body with no Content-Type is also 415. A request with no body
// at all (a GET) and a JSON one go on with next(). Today it lets everything through.
import type { NextFunction, Request, Response } from "express";

export function requireJson(req: Request, res: Response, next: NextFunction): void {
  void req;
  void res;
  next();
}
