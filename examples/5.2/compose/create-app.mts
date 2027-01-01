// file: examples/5.2/compose/create-app.mts
// The composition root of the app: it creates each part from the one before and mounts
// the result. Defaults live here, not in the layers; the prefix is checked at start.
import express from "express";
import type { ErrorRequestHandler, Express } from "express";
import { handleError, HttpError, toKnownError } from "../handle-error-cut.mts";
import { AppError } from "../layers/app-error-cut.mts";
import { createController } from "./orders/controller.mts";
import { createOrdersRouter } from "./orders/router.mts";
import { createService } from "./orders/service.mts";
import type { Repository } from "./repository.mts";

export interface AppDeps {
  readonly repository: Repository;
  readonly bodyLimit?: string; // default "100kb"
  readonly prefix?: string; // default "": no prefix
}

const edge: ErrorRequestHandler = (err: unknown, _req, res, _next) => {
  const known = err instanceof AppError
    ? new HttpError(400, err.code, err.message)
    : toKnownError(err);
  handleError(res, known, () => undefined);
};

export function createApp(deps: AppDeps): Express {
  const { repository, bodyLimit = "100kb", prefix = "" } = deps;
  if (prefix !== "" && !prefix.startsWith("/")) {
    throw new RangeError(`prefix must start with "/", got "${prefix}"`);
  }
  const app = express();
  // The mount path is matched with this setting; routers carry their own strict and
  // caseSensitive options.
  app.enable("case sensitive routing");
  const controller = createController(createService(repository));
  app.use(express.json({ limit: bodyLimit }));
  app.use(prefix, createOrdersRouter(controller));
  app.use(edge);
  return app;
}
