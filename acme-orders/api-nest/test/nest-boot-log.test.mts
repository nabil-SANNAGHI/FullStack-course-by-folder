// file: acme-orders/api-nest/test/nest-boot-log.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { startHosted } from "./hosted-helpers.mts";

const limit = { timeout: 30_000 };

test("at debug, Nest's boot lines are in the service's own JSON rows, first", limit,
  async (t) => {
    const { rows } = await startHosted(t, { LOG_LEVEL: "debug" });
    const nest = rows.filter((r) => typeof r["context"] === "string");
    assert.equal(nest[0]?.["msg"], "Starting Nest application...");
    assert.equal(nest[0]?.["context"], "NestFactory");
    assert.ok(nest.some((r) => r["context"] === "RouterExplorer"));
    assert.ok(nest.every((r) => r["level"] === "debug"));
    assert.equal(rows.at(-1)?.["msg"], "listening");
  });

test("at the default level none of them is written", limit, async (t) => {
  const { rows } = await startHosted(t, {});
  assert.deepEqual(rows.filter((r) => typeof r["context"] === "string"), []);
});

test("the ready row says how long the process took to get there", limit, async (t) => {
  const { rows } = await startHosted(t, {});
  const ready = rows.find((r) => r["msg"] === "api-nest ready");
  assert.equal(typeof ready?.["sinceStartMs"], "number");
  assert.ok(Number(ready?.["sinceStartMs"]) > 0);
});
