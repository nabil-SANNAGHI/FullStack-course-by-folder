// file: examples/5.2/layers/app.mts
// The layered app: the routes of fat-handler.mts. The edge, not the service, chooses
// the status: an AppError with code INVALID_INPUT becomes a 400 (Section 4.8.8).
import express from "express";
import type { ErrorRequestHandler, Express } from "express";
import { handleError, HttpError, toKnownError } from "../handle-error-cut.mts";
import { AppError } from "./app-error-cut.mts";
import { ordersRouter } from "./orders/router.mts";

const edge: ErrorRequestHandler = (err: unknown, _req, res, _next) => {
  const known = err instanceof AppError
    ? new HttpError(400, err.code, err.message)
    : toKnownError(err);
  handleError(res, known, () => undefined);
};

export function layeredApp(): Express {
  const app = express();
  app.use(express.json());
  app.use(ordersRouter);
  app.use(edge);
  return app;
}
