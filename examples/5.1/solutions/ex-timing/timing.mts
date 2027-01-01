// file: examples/5.1/solutions/ex-timing/timing.mts
// Solution of exercise 5 (Sections 5.1.3, 5.1.8): one `close` listener covers both
// ends, because `close` follows an answer and an abort; res.writableFinished tells
// them apart, so there is no second listener and no flag.
import type { NextFunction, Request, RequestHandler, Response } from "express";

export function timing(log: (line: string) => void): RequestHandler {
  return (req: Request, res: Response, next: NextFunction): void => {
    const began = performance.now();
    res.on("close", () => {
      const ms = Math.round(performance.now() - began);
      const outcome = res.writableFinished ? String(res.statusCode) : "aborted";
      log(`${req.method} ${req.originalUrl} ${outcome} ${ms}ms`);
    });
    next();
  };
}
