// file: acme-orders/server/test/process-handlers.test.mts
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { test } from "node:test";
import { createLogger } from "../src/log/logger.mts";
import type { Fields } from "../src/log/logger.mts";
import { EXIT_FAILURE, installProcessHandlers } from "../src/process-handlers.mts";

// An emitter stands in for `process`, so no test can end the test runner. Nothing here
// opens a timer or a socket.
function setup() {
  const lines: string[] = [];
  const exits: number[] = [];
  const loggedAtExit: number[] = []; // lines already written when exit was called
  const target = new EventEmitter();
  const log = createLogger({ sink: (line) => void lines.push(line) });
  const dispose = installProcessHandlers({
    log,
    target,
    exit: (code) => {
      exits.push(code);
      loggedAtExit.push(lines.length);
    },
  });
  const rows = () => lines.map((line) => JSON.parse(line) as Fields);
  return { target, exits, loggedAtExit, rows, dispose };
}

test("an uncaught exception is logged once and exits 1", () => {
  const { target, exits, loggedAtExit, rows } = setup();
  target.emit("uncaughtException", new Error("boom in timer"), "uncaughtException");
  assert.deepEqual(exits, [EXIT_FAILURE]);
  assert.deepEqual(loggedAtExit, [1]); // the line is written before the exit
  const [row, ...rest] = rows();
  assert.equal(rest.length, 0);
  assert.equal(row?.level, "error");
  assert.equal(row?.origin, "uncaughtException");
  assert.equal((row?.error as Fields).message, "boom in timer");
});

test("a second failure while dying logs nothing more", () => {
  const { target, exits, rows } = setup();
  target.emit("uncaughtException", new Error("first"), "uncaughtException");
  target.emit("unhandledRejection", new Error("second"));
  target.emit("uncaughtException", new Error("third"), "uncaughtException");
  assert.equal(rows().length, 1);
  assert.deepEqual(exits, [1]);
});

test("an unhandled rejection exits 1, even for a value that is not an Error", () => {
  const { target, exits, rows } = setup();
  target.emit("unhandledRejection", "out of stock");
  assert.deepEqual(exits, [1]);
  assert.equal(rows()[0]?.origin, "unhandledRejection");
  assert.equal(rows()[0]?.error, "out of stock");
});

test("a warning is logged at warn and does not exit", () => {
  const { target, exits, rows } = setup();
  const warning = Object.assign(new Error("custom thing"), { name: "AcmeWarning" });
  target.emit("warning", warning);
  assert.deepEqual(exits, []);
  assert.equal(rows().length, 1);
  assert.equal(rows()[0]?.level, "warn");
  assert.equal((rows()[0]?.warning as Fields).name, "AcmeWarning");
});

test("dispose removes the three listeners", () => {
  const { target, exits, rows, dispose } = setup();
  const events = ["uncaughtException", "unhandledRejection", "warning"];
  assert.deepEqual(events.map((name) => target.listenerCount(name)), [1, 1, 1]);
  dispose();
  assert.deepEqual(events.map((name) => target.listenerCount(name)), [0, 0, 0]);
  target.emit("warning", new Error("late"));
  assert.equal(rows().length, 0);
  assert.deepEqual(exits, []);
});
