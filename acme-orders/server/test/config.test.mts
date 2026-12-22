// file: acme-orders/server/test/config.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { ConfigError, SECRET_NAMES, describeConfig, loadConfig } from "../src/config.mts";

// The tests pass plain objects and never touch process.env, so none leaks into another.
const TOKEN = "tok_fake1_abcdefghijklmnop";
const env = { API_TOKEN: TOKEN, PATH: "/usr/bin" }; // PATH: other variables are ignored

function invalid(raw: Record<string, string>): ConfigError {
  try {
    loadConfig(raw);
  } catch (error) {
    assert.ok(error instanceof ConfigError, String(error));
    return error;
  }
  return assert.fail(`loaded: ${JSON.stringify(raw)}`);
}

const RANGES = [
  ["PORT", 1, 65_535],
  ["BODY_LIMIT_BYTES", 1, 10_485_760],
  ["HEADERS_TIMEOUT_MS", 1, 3_600_000],
  ["REQUEST_TIMEOUT_MS", 1, 3_600_000],
  ["KEEP_ALIVE_TIMEOUT_MS", 1, 3_600_000],
  ["CHECK_INTERVAL_MS", 1, 3_600_000],
] as const;

test("absent settings take their defaults", () => {
  assert.deepEqual(loadConfig(env), {
    PORT: 3671,
    DATA_DIR: ".dev-orders",
    BODY_LIMIT_BYTES: 1_048_576,
    HEADERS_TIMEOUT_MS: 60_000,
    REQUEST_TIMEOUT_MS: 300_000,
    KEEP_ALIVE_TIMEOUT_MS: 5_000,
    CHECK_INTERVAL_MS: 30_000,
    LOG_LEVEL: "info",
    API_TOKEN: TOKEN,
  });
});

test("each number is read from digits and held to its range", () => {
  for (const [name, min, max] of RANGES) {
    assert.equal(loadConfig({ ...env, [name]: String(min) })[name], min);
    assert.equal(loadConfig({ ...env, [name]: String(max) })[name], max);
    assert.deepEqual(invalid({ ...env, [name]: String(min - 1) }).names, [name]);
    assert.deepEqual(invalid({ ...env, [name]: String(max + 1) }).names, [name]);
  }
  assert.equal(loadConfig({ ...env, LOG_LEVEL: "debug" }).LOG_LEVEL, "debug");
});

test("an empty, signed, decimal or spaced number is rejected", () => {
  for (const bad of ["", " ", "-1", "1.5", "1e3", "0x10", " 80", "80 "]) {
    assert.deepEqual(invalid({ ...env, PORT: bad }).names, ["PORT"], JSON.stringify(bad));
  }
});

test("a bad value is reported by name, never by value", () => {
  const error = invalid({ PORT: "99999x", LOG_LEVEL: "verbose", API_TOKEN: "hunter2" });
  assert.deepEqual(error.names, ["PORT", "LOG_LEVEL", "API_TOKEN"]);
  assert.equal(error.message, "invalid configuration: PORT, LOG_LEVEL, API_TOKEN");
  for (const value of ["99999x", "verbose", "hunter2"]) {
    assert.ok(!error.message.includes(value), value);
  }
});

test("the loaded configuration cannot be changed", () => {
  const config = loadConfig(env);
  assert.ok(Object.isFrozen(config));
  assert.throws(() => {
    (config as { PORT: number }).PORT = 1;
  }, TypeError);
  assert.equal(config.PORT, 3671);
});

test("describeConfig shows every setting except the secrets", () => {
  const config = loadConfig(env);
  const shown = describeConfig(config);
  assert.deepEqual(Object.keys(shown), Object.keys(config));
  assert.equal(shown["PORT"], 3671);
  for (const name of SECRET_NAMES) assert.equal(shown[name], "[redacted]");
  assert.ok(!JSON.stringify(shown).includes(TOKEN));
});

test("a process variable beats a file value", () => {
  const file = `PORT=4000\nLOG_LEVEL=debug\nAPI_TOKEN=${TOKEN}`;
  const config = loadConfig({ PORT: "5000" }, file);
  assert.equal(config.PORT, 5000); // the environment wins
  assert.equal(config.LOG_LEVEL, "debug"); // the file fills what the environment lacks
  assert.equal(config.API_TOKEN, TOKEN);
  // a key that is present but undefined does not hide the file's value
  assert.equal(loadConfig({ PORT: undefined }, file).PORT, 4000);
});

test("a secret has no default and a short one is refused", () => {
  assert.deepEqual(invalid({}).names, ["API_TOKEN"]);
  assert.deepEqual(invalid({ API_TOKEN: "x".repeat(19) }).names, ["API_TOKEN"]);
  assert.equal(loadConfig({ API_TOKEN: "x".repeat(20) }).API_TOKEN.length, 20);
});
