// file: examples/3.8/proxy-app/src/auth/auth.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { decide } from "./rules.ts";
import { sessionFromToken } from "./session.ts";

const allow = { action: "allow" };
const toSignIn = { action: "redirect", to: "/sign-in" };

test("an anonymous visitor to the backoffice is sent to sign-in", () => {
  assert.deepEqual(decide("/backoffice", undefined), toSignIn);
  assert.deepEqual(decide("/backoffice/publish", undefined), toSignIn);
  assert.deepEqual(decide("/catalog", undefined), allow);
});

test("sign-in is never redirected, even when every path is guarded", () => {
  assert.deepEqual(decide("/sign-in", undefined, () => true), allow);
});

test("the optimistic check passes a forged token; the lookup does not", () => {
  assert.deepEqual(decide("/backoffice", "anything"), allow);
  assert.equal(sessionFromToken("anything"), null);
  assert.equal(sessionFromToken("tok-ana")?.role, "staff");
});

test("a value that is not shaped like a token fails the check", () => {
  assert.deepEqual(decide("/backoffice", "two words"), toSignIn);
  assert.deepEqual(decide("/backoffice", ""), toSignIn);
});
