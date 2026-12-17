import assert from "node:assert/strict";
import { test } from "node:test";
import { readEnv } from "../src/config/env";
import { contentSecurityPolicy, securityHeaders } from "../src/security/headers";

const secret = "x".repeat(32);

test("headers: the list has the five keys, once each", () => {
  const keys = securityHeaders(false).map((h) => h.key).sort();
  assert.deepEqual(keys, [
    "Content-Security-Policy",
    "Referrer-Policy",
    "Strict-Transport-Security",
    "X-Content-Type-Options",
    "X-Frame-Options",
  ]);
});

test("csp: nothing may frame the page or embed an object", () => {
  const csp = contentSecurityPolicy(false);
  assert.match(csp, /frame-ancestors 'none'/);
  assert.match(csp, /object-src 'none'/);
});

test("csp: 'unsafe-eval' appears only in development", () => {
  assert.doesNotMatch(contentSecurityPolicy(false), /unsafe-eval/);
  assert.match(contentSecurityPolicy(true), /unsafe-eval/);
});

test("env: development needs no secrets and defaults APP_ENV", () => {
  assert.equal(readEnv({}).APP_ENV, "development");
});

test("env: production with a short secret fails and names it", () => {
  const source = { APP_ENV: "production", SESSION_SECRET: "short", PAYMENT_KEY: "sk_a" };
  assert.throws(() => readEnv(source), /Invalid environment: SESSION_SECRET$/);
});

test("env: the error never contains a value", () => {
  const value = "short-but-secret";
  const source = { APP_ENV: "production", SESSION_SECRET: value, PAYMENT_KEY: "sk_a" };
  assert.throws(() => readEnv(source), (error: Error) => !error.message.includes(value));
});

test("env: production with no variables names both; a valid set passes", () => {
  assert.throws(
    () => readEnv({ APP_ENV: "production" }),
    /Invalid environment: SESSION_SECRET, PAYMENT_KEY$/,
  );
  const valid = { APP_ENV: "production", SESSION_SECRET: secret, PAYMENT_KEY: "sk_a" };
  const ok = readEnv(valid);
  assert.equal(ok.PAYMENT_KEY, "sk_a");
});
