// file: acme-orders/server/test/shutdown-config.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { ConfigError } from "../src/config.mts";
import { loadShutdownConfig } from "../src/shutdown/shutdown-config.mts";

// The variable names a bad environment is refused with; none when it is accepted.
function refused(env: Record<string, string | undefined>): readonly string[] {
  try {
    loadShutdownConfig(env);
  } catch (error) {
    assert.ok(error instanceof ConfigError);
    return error.names;
  }
  return [];
}

test("defaults, parsed values, the bounds and a frozen result", () => {
  const config = loadShutdownConfig({ PATH: "/bin", SHUTDOWN_TIMEOUT_MS: undefined });
  assert.deepEqual(config, { SHUTDOWN_TIMEOUT_MS: 10_000, READINESS_GRACE_MS: 5_000 });
  assert.ok(Object.isFrozen(config));
  const set = { SHUTDOWN_TIMEOUT_MS: "30000", READINESS_GRACE_MS: "0" };
  assert.deepEqual(loadShutdownConfig(set), {
    SHUTDOWN_TIMEOUT_MS: 30_000,
    READINESS_GRACE_MS: 0,
  });
  // each bound, one step inside and one step outside
  assert.deepEqual(refused({ SHUTDOWN_TIMEOUT_MS: "1", READINESS_GRACE_MS: "0" }), []);
  assert.deepEqual(refused({ SHUTDOWN_TIMEOUT_MS: "0" }), ["SHUTDOWN_TIMEOUT_MS"]);
  const top = { READINESS_GRACE_MS: "4000" };
  assert.deepEqual(refused({ ...top, SHUTDOWN_TIMEOUT_MS: "600000" }), []);
  assert.deepEqual(refused({ ...top, SHUTDOWN_TIMEOUT_MS: "600001" }), [
    "SHUTDOWN_TIMEOUT_MS",
  ]);
  const long = { SHUTDOWN_TIMEOUT_MS: "600000" };
  assert.deepEqual(refused({ ...long, READINESS_GRACE_MS: "120000" }), []);
  assert.deepEqual(refused({ ...long, READINESS_GRACE_MS: "120001" }), [
    "READINESS_GRACE_MS",
  ]);
});

test("a bad value names the variable and never prints the value", () => {
  const env = { SHUTDOWN_TIMEOUT_MS: "12s-hunter2", READINESS_GRACE_MS: "-5" };
  assert.throws(
    () => loadShutdownConfig(env),
    (error: unknown) => {
      assert.ok(error instanceof ConfigError);
      assert.deepEqual(error.names, ["SHUTDOWN_TIMEOUT_MS", "READINESS_GRACE_MS"]);
      const text = "invalid configuration: SHUTDOWN_TIMEOUT_MS, READINESS_GRACE_MS";
      assert.equal(error.message, text);
      assert.ok(!error.message.includes("hunter2"));
      return true;
    },
  );
  // digits only: an empty string is not read as 0 (Section 1.12.8)
  assert.deepEqual(refused({ SHUTDOWN_TIMEOUT_MS: "" }), ["SHUTDOWN_TIMEOUT_MS"]);
  assert.deepEqual(refused({ READINESS_GRACE_MS: "1.5" }), ["READINESS_GRACE_MS"]);
});

test("the grace must be below the timeout, so the drain has time left", () => {
  const same = { SHUTDOWN_TIMEOUT_MS: "5000", READINESS_GRACE_MS: "5000" };
  assert.deepEqual(refused(same), ["READINESS_GRACE_MS"]);
  const below = { SHUTDOWN_TIMEOUT_MS: "5000", READINESS_GRACE_MS: "4999" };
  assert.deepEqual(refused(below), []);
  // the default grace (5 000) is above a short timeout: the timeout is refused by name
  assert.deepEqual(refused({ SHUTDOWN_TIMEOUT_MS: "3000" }), ["READINESS_GRACE_MS"]);
});
