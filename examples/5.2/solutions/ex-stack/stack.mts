// file: examples/5.2/solutions/ex-stack/stack.mts
// Solution of exercise 1 (Sections 5.2.2, 5.2.13): `early` has four parameters but sits
// before the route, and an error pending skips every layer behind it; `three` has
// three, so it is a plain layer that an error skips; the final handler answers. The fix
// is one four-parameter handler, last.
import express from "express";
import type { Express, NextFunction, Request, Response } from "express";
import { handleError } from "../../handle-error-cut.mts";
import { addRoutes, quiet } from "../../exercises/ex-stack/given.mts";

export const prediction: string = "default";

export function buildFixed(): Express {
  const app = express();
  addRoutes(app);
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    handleError(res, err, quiet);
  });
  return app;
}
