// file: examples/5.2/exercises/ex-midstream/check-midstream.mjs
// Usage (repository root): node examples/5.2/exercises/ex-midstream/check-midstream.mjs
// Solution: SOLUTION=1, same command (checks examples/5.2/solutions/ex-midstream).
// Runs your provesMidstream against eight apps, each on port 0 and closed by its
// close(): two correct (one logs late), and six that each break one part of the
// failure's handling.
import { once } from "node:events";
import { Readable } from "node:stream";
import express from "express";
import { finish, load, test } from "../harness.mjs";
import {
  createFakeRepository,
  createOrderService,
  createOrdersController,
  errorHandler,
  logRows,
  ordersRouter,
  requestContext,
} from "../lab.mts";

const { provesMidstream } = await load(import.meta.dirname, "midstream-test.mts");
const LINE = "{\"ref\":\"PO-1\"}\n";
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
// One line, a pause so the line is written, then the failure.
const source = () => Readable.from((async function* () {
  yield LINE;
  await sleep(20);
  throw new Error("disk");
})());
// Variants: [name, wrap the route? , error layer]; the lab router handles the rest.
const answer = (logger, how) => (error, req, res, next) => {
  if (how === "slow") { // the row comes 250 ms after the cut
    return void setTimeout(() => errorHandler(logger)(error, req, res, next), 250);
  }
  if (how === "good" || how === "noContext") {
    return errorHandler(logger)(error, req, res, next);
  }
  if (how === "unlogged") return void res.destroy();
  if (how === "twice") { // the second row comes 40 ms after the first
    setTimeout(() => logger.error("request failed", { code: "INTERNAL" }), 40);
    return errorHandler(logger)(error, req, res, next);
  }
  logger.error("request failed", { code: "UNKNOWN" }); // wrongCode
  res.destroy();
};
// Routes that handle the source error themselves instead of the lab pipeline.
const ownRoute = (logger, how) => (_req, res) => {
  res.status(200).type("application/x-ndjson");
  const lines = source();
  lines.pipe(res, { end: false });
  lines.on("error", () => {
    logger.error("request failed", { code: "INTERNAL" });
    if (how === "cleanEnd") return void res.end();
    res.write("{\"error\":{\"code\":\"INTERNAL\"}}\n", () => res.destroy());
  });
};
function variant(how) {
  return async () => {
    const { logger, rows } = logRows();
    const repository = { ...createFakeRepository(), exportLines: source };
    const app = express();
    if (how !== "noContext") app.use(requestContext());
    if (how === "cleanEnd" || how === "secondAnswer") {
      app.get("/orders/export", ownRoute(logger, how));
    } else {
      const controller = createOrdersController(createOrderService(repository));
      app.use(ordersRouter(controller, { bodyLimit: 1024 }));
      app.use(answer(logger, how));
    }
    const server = app.listen(0, "127.0.0.1");
    await once(server, "listening");
    return {
      url: `http://127.0.0.1:${server.address().port}`,
      rows,
      close: async () => {
        server.closeAllConnections();
        server.close();
      },
    };
  };
}
const cases = [
  ["good", true, "a correct app: cut once, one row with code INTERNAL and the id"],
  ["slow", true, "a correct app whose row is written 250 ms after the cut"],
  ["unlogged", false, "no row is written"],
  ["twice", false, "the failure is logged twice, the second row 40 ms later"],
  ["wrongCode", false, "the row says code UNKNOWN"],
  ["noContext", false, "the row has no request id (no context layer)"],
  ["cleanEnd", false, "the body ends cleanly, truncated and looking complete"],
  ["secondAnswer", false, "a JSON error is written into the stream, then the cut"],
];
for (const [how, expected, label] of cases) {
  let said;
  try {
    said = await provesMidstream(variant(how));
  } catch (error) {
    said = `threw ${error.message}`;
  }
  test(`${label}: ${expected}`, said === expected);
}
finish("provesMidstream is true for the correct app and false for each broken one",
  "ex-midstream: provesMidstream(start), true only for the correct failure handling");
