// file: examples/5.1/exercises/ex-timing/timing.mts
// Exercise 5 (Sections 5.1.3, 5.1.8): timing(log) returns a middleware that calls
// log(line) exactly once per request, when the connection is done with it. The line is
// `<method> <originalUrl> <outcome> <n>ms`: the outcome is the status code of an
// answer that was fully sent, or `aborted` when the client left first (a response that
// never finishes); n is the whole milliseconds since the middleware ran
// (performance.now()). Order of the `finish` and `close` events is not a contract
// (Section 5.1.8). Today it logs nothing.
import type { NextFunction, Request, RequestHandler, Response } from "express";

export function timing(log: (line: string) => void): RequestHandler {
  return (_req: Request, _res: Response, next: NextFunction): void => {
    void log;
    next();
  };
}
