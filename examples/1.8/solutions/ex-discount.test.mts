// file: examples/1.8/solutions/ex-discount.test.mts
// execFileSync runs a program, waits, and returns its output (Chapter 4.9);
// process.execPath is the path of the node that runs this test.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { test } from "node:test";

const consumer = `${import.meta.dirname}/ex-discount-consumer.cts`;

test("CommonJS require() gets the function and its helper", () => {
  const output = execFileSync(process.execPath, [consumer], { encoding: "utf8" });
  assert.equal(output, "discount: 425 to pay: 3825\n");
});

test("require() of a module with top-level await fails", () => {
  const args = [consumer, "./ex-discount-async.mts"];
  assert.throws(
    // stdio "pipe": keep the child's error output out of the test report
    () => execFileSync(process.execPath, args, { encoding: "utf8", stdio: "pipe" }),
    (error: unknown) =>
      error instanceof Error &&
      "stderr" in error &&
      String(error.stderr).includes("ERR_REQUIRE_ASYNC_MODULE"),
  );
});
