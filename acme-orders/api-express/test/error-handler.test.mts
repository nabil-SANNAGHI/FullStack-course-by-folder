// file: acme-orders/api-express/test/error-handler.test.mts
import assert from "node:assert/strict";
import http from "node:http";
import { PassThrough } from "node:stream";
import { test } from "node:test";
import express from "express";
import { withContext } from "../../server/src/context/request-context.mts";
import { HttpError } from "../../server/src/http/body.mts";
import { errorHandler } from "../src/errors/error-handler.mts";
import { logRows, stubRes } from "./stubs.mts";

// Runs the error layer on one error, inside a request context unless `tenantId` is
// undefined, and returns what it answered and logged.
function answerTo(error: unknown, headersSent = false, tenantId?: string) {
  const { logger, rows } = logRows();
  const { res, answer } = stubRes(headersSent);
  const layer = errorHandler(logger);
  const run = () => layer(error, {} as never, res as never, () => {});
  if (tenantId === undefined) run();
  else withContext({ requestId: "r-1", tenantId }, run);
  return { answer, rows };
}

// A real rejection: express.json reading a hand-built message over its limit.
async function parserError(body: string, limit: number): Promise<unknown> {
  const req = new http.IncomingMessage(new PassThrough() as never);
  const length = String(Buffer.byteLength(body));
  Object.assign(req, { method: "POST", url: "/" });
  Object.assign(req.headers, { "content-type": "application/json" });
  req.headers["content-length"] = length;
  req.push(body);
  req.push(null);
  const res = new http.ServerResponse(req);
  return new Promise((resolve) => express.json({ limit })(req, res, resolve));
}

test("the error layer has four parameters, or Express skips it", () => {
  assert.equal(errorHandler(logRows().logger).length, 4);
});

test("an HttpError is answered with its status and code, logged as a warning", () => {
  const { answer, rows } = answerTo(new HttpError(404, "GONE", "no such order"));
  assert.equal(answer.status, 404);
  assert.equal(answer.headers["content-type"], "application/json");
  assert.equal(answer.body, '{"error":{"code":"GONE","message":"no such order"}}');
  assert.equal(rows.length, 1);
  assert.equal(rows[0]?.["msg"], "request rejected");
  assert.equal(rows[0]?.["level"], "warn");
  assert.equal(rows[0]?.["tenantId"], "unknown"); // no context: the fallback
});

test("a body-parser error becomes 413 or 400, as the Part 04 server does", async () => {
  const big = answerTo(await parserError('{"ref":"PO-1"}', 10), false, "t-7");
  assert.equal(big.answer.status, 413);
  assert.equal(big.answer.headers["connection"], "close"); // an unread body
  assert.equal(
    big.answer.body,
    '{"error":{"code":"BODY_TOO_LARGE","message":"body over 10 bytes"}}',
  );
  assert.equal(big.rows[0]?.["tenantId"], "t-7");
  assert.equal(big.rows[0]?.["requestId"], "r-1");
  const json = answerTo({ status: 400, type: "entity.parse.failed", body: "{secret" });
  assert.equal(json.answer.status, 400);
  assert.equal(json.answer.body?.includes("secret"), false); // err.body is never read
  assert.equal(JSON.parse(json.answer.body ?? "").error.code, "BAD_JSON");
  const other = answerTo({ status: 415, type: "encoding.unsupported" });
  assert.equal(other.answer.status, 415);
  assert.deepEqual(JSON.parse(other.answer.body ?? "").error, {
    code: "BAD_REQUEST",
    message: "the request cannot be read",
  });
});

test("an unknown error is 500 INTERNAL with no message and one error row", () => {
  const { answer, rows } = answerTo(new Error("disk full"));
  assert.equal(answer.status, 500);
  assert.equal(answer.body, '{"error":{"code":"INTERNAL"}}');
  assert.equal(rows.length, 1);
  assert.equal(rows[0]?.["msg"], "request failed");
  assert.equal(rows[0]?.["level"], "error");
  // Only an integer from 400 to 499 with a string `type` is a parser rejection.
  assert.equal(answerTo({ status: 499, type: "x" }).answer.status, 499);
  const rest = [{ status: 500, type: "entity.too.large" }, { status: 399, type: "x" },
    { status: 400.5, type: "x" }, { status: "400", type: "x" }, { status: 400 }, null];
  for (const error of rest) {
    const { answer } = answerTo(error);
    assert.equal(answer.status, 500, JSON.stringify(error));
    assert.equal(answer.body, '{"error":{"code":"INTERNAL"}}');
  }
});

test("headers already sent: the connection is destroyed and nothing is written", () => {
  const { answer, rows } = answerTo(new Error("late"), true);
  assert.equal(answer.destroyed, true);
  assert.equal(answer.status, undefined);
  assert.equal(answer.body, undefined);
  assert.equal(rows[0]?.["msg"], "request failed"); // still logged
});

test("a client that left gets nothing, and the log says so", () => {
  const gone = Object.assign(new Error("aborted"), { code: "ECONNRESET" });
  const { answer, rows } = answerTo(gone);
  assert.equal(answer.destroyed, true);
  assert.equal(answer.status, undefined);
  assert.equal(rows.length, 1);
  assert.equal(rows[0]?.["msg"], "client left");
  assert.equal(rows[0]?.["code"], "ECONNRESET");
});
