// file: examples/1.7/solutions/ex-connection-leak.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { FakeConnection, withConnection } from "./ex-connection-leak.mts";

// sql "" makes the query fail; closeFails makes close fail.
function run(closeFails: boolean, sql: string, log: string[]): Promise<number> {
  return withConnection(
    async () => new FakeConnection(closeFails, log),
    async (connection) => {
      log.push("work");
      return connection.query(sql);
    },
  );
}

test("success: the result, then close", async () => {
  const log: string[] = [];
  assert.equal(await run(false, "SELECT 1", log), 3);
  assert.deepEqual(log, ["work", "close"]);
});

test("work fails: its error, and the connection is still closed", async () => {
  const log: string[] = [];
  await assert.rejects(run(false, "", log), { message: "query failed" });
  assert.deepEqual(log, ["work", "close"]);
});

test("close fails: the close error", async () => {
  const log: string[] = [];
  await assert.rejects(run(true, "SELECT 1", log), { message: "close failed" });
});

test("both fail: a SuppressedError keeps both", async () => {
  await assert.rejects(run(true, "", []), (error: unknown) => {
    if (!(error instanceof SuppressedError)) return false;
    assert.equal(String(error.error), "Error: close failed");
    assert.equal(String(error.suppressed), "Error: query failed");
    return true;
  });
});
