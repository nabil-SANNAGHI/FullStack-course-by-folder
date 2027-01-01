// file: examples/5.1/solutions/ex-json/require-json.mts
// Solution of exercise 2 (Section 5.1.7): req.is(types) is null with no
// body, a type string for a JSON one and false for any other, or for none.
import type { NextFunction, Request, Response } from "express";

export function requireJson(req: Request, res: Response, next: NextFunction): void {
  if (req.is(["json", "+json"]) === false) {
    res.status(415).json({ error: "UNSUPPORTED_MEDIA_TYPE" });
    return;
  }
  next();
}
