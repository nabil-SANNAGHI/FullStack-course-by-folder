// file: acme-orders/server/test/diag-config.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { ConfigError } from "../src/config.mts";
import { describeDiagConfig, loadDiagConfig } from "../src/diag/diag-config.mts";

const TOKEN = "tok_fake1_abcdefghijklmnop"; // 26 characters
const DIR = "/var/lib/acme/snapshots"; // an absolute path; nothing is created here

function failure(env: Record<string, string | undefined>): ConfigError {
  try {
    loadDiagConfig(env);
  } catch (error) {
    assert.ok(error instanceof ConfigError, "the same ConfigError as config.mts");
    return error;
  }
  assert.fail("expected a ConfigError");
}

test("an empty environment: off, no token and no folder needed, every default", () => {
  const config = loadDiagConfig({});
  assert.deepEqual(config, {
    DIAG_ENABLED: false,
    DIAG_PORT: 3672,
    SNAPSHOT_MAX_FILES: 3,
    SNAPSHOT_MIN_INTERVAL_MS: 600_000,
    SNAPSHOT_MAX_HEAP_MB: 512,
  });
  assert.ok(Object.isFrozen(config));
  assert.equal(loadDiagConfig({ DIAG_PORT: undefined }).DIAG_PORT, 3672); // as unset
  // No default folder: a fixed name in the shared temp folder could be made by another
  // user first (Section 4.10.11, Limits).
  assert.equal(config.SNAPSHOT_DIR, undefined);
  assert.equal(loadDiagConfig({ SNAPSHOT_DIR: DIR }).SNAPSHOT_DIR, DIR); // allowed
});

test("enabled needs a token of 20 characters; the error names the variable", () => {
  for (const token of [undefined, "", "short-secret", TOKEN.slice(0, 19)]) {
    const error = failure({ DIAG_ENABLED: "true", DIAG_TOKEN: token, SNAPSHOT_DIR: DIR });
    assert.deepEqual(error.names, ["DIAG_TOKEN"]);
    assert.ok(!error.message.includes("short-secret"));
  }
  const enabled = { DIAG_ENABLED: "true", SNAPSHOT_DIR: DIR };
  const config = loadDiagConfig({ ...enabled, DIAG_TOKEN: TOKEN.slice(0, 20) });
  assert.equal(config.DIAG_ENABLED, true);
  assert.deepEqual(failure({ DIAG_ENABLED: "yes" }).names, ["DIAG_ENABLED"]);
});

test("enabled needs a snapshot folder; the error names it", () => {
  const withToken = { DIAG_ENABLED: "true", DIAG_TOKEN: TOKEN };
  assert.deepEqual(failure(withToken).names, ["SNAPSHOT_DIR"]);
  assert.deepEqual(failure({ ...withToken, SNAPSHOT_DIR: "" }).names, ["SNAPSHOT_DIR"]);
  // Both missing: both named, in the order of the schema.
  const both = failure({ DIAG_ENABLED: "true" });
  assert.deepEqual(both.names, ["DIAG_TOKEN", "SNAPSHOT_DIR"]);
  assert.equal(loadDiagConfig({ ...withToken, SNAPSHOT_DIR: DIR }).SNAPSHOT_DIR, DIR);
});

test("a setting out of bounds names its variable and not its value", () => {
  const bad: [string, string][] = [
    ["DIAG_PORT", "65536"],
    ["DIAG_PORT", "abc"],
    ["DIAG_PORT", ""],
    ["SNAPSHOT_DIR", ""],
    ["SNAPSHOT_MAX_FILES", "0"],
    ["SNAPSHOT_MAX_FILES", "21"],
    ["SNAPSHOT_MIN_INTERVAL_MS", "-1"],
    ["SNAPSHOT_MIN_INTERVAL_MS", "86400001"],
    ["SNAPSHOT_MAX_HEAP_MB", "0"],
    ["SNAPSHOT_MAX_HEAP_MB", "16385"],
  ];
  for (const [name, value] of bad) {
    const error = failure({ [name]: value });
    assert.deepEqual(error.names, [name], `${name}=${value}`);
    assert.ok(!error.message.includes(value) || value === "");
  }
  // The bounds themselves are allowed.
  const edges = loadDiagConfig({
    DIAG_PORT: "65535",
    SNAPSHOT_MAX_FILES: "20",
    SNAPSHOT_MIN_INTERVAL_MS: "86400000",
    SNAPSHOT_MAX_HEAP_MB: "16384",
  });
  assert.deepEqual(
    [edges.DIAG_PORT, edges.SNAPSHOT_MAX_FILES, edges.SNAPSHOT_MIN_INTERVAL_MS],
    [65_535, 20, 86_400_000],
  );
  assert.equal(edges.SNAPSHOT_MAX_HEAP_MB, 16_384);
  const lows = loadDiagConfig({
    DIAG_PORT: "0",
    SNAPSHOT_MAX_FILES: "1",
    SNAPSHOT_MIN_INTERVAL_MS: "0",
    SNAPSHOT_MAX_HEAP_MB: "1",
  });
  assert.deepEqual(
    [lows.DIAG_PORT, lows.SNAPSHOT_MAX_FILES, lows.SNAPSHOT_MIN_INTERVAL_MS],
    [0, 1, 0],
  );
  assert.equal(lows.SNAPSHOT_MAX_HEAP_MB, 1);
});

test("the description of the configuration hides the token", () => {
  const config = loadDiagConfig({
    DIAG_ENABLED: "true",
    DIAG_TOKEN: TOKEN,
    SNAPSHOT_DIR: DIR,
  });
  const description = describeDiagConfig(config);
  assert.ok(!JSON.stringify(description).includes(TOKEN));
  assert.equal(description["DIAG_TOKEN"], "[redacted]");
  assert.equal(description["DIAG_PORT"], 3672);
  assert.equal(describeDiagConfig(loadDiagConfig({}))["DIAG_TOKEN"], "unset");
});
