// file: examples/3.6/exercises/ex-validate.test.mts
// Your file:  node --test examples/3.6/exercises/ex-validate.test.mts
// Solution:   SOLUTION=1 node --test examples/3.6/exercises/ex-validate.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import type { SignupState } from "./ex-validate.mts";

const target = process.env["SOLUTION"] === "1" ? "../solutions" : ".";
const { signupAction, initialSignupState } = (await import(
  `${target}/ex-validate.mts`
)) as typeof import("./ex-validate.mts");

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) data.set(name, value);
  return data;
}

test("a valid form is saved with the e-mail trimmed", async () => {
  const state = await signupAction(
    initialSignupState,
    form({ email: " ana@acme.test ", plan: "team" }),
  );
  assert.deepEqual(state, { status: "saved", email: "ana@acme.test" });
});

test("a bad e-mail comes back as a field error and the typed values", async () => {
  const state = await signupAction(
    initialSignupState,
    form({ email: "ana-at-acme", plan: "free" }),
  );
  assert.equal(state.status, "invalid");
  if (state.status !== "invalid") return;
  assert.deepEqual(state.values, { email: "ana-at-acme", plan: "free" });
  assert.equal(state.errors.email?.length, 1);
  assert.equal(state.errors.plan, undefined);
});

test("an unknown plan is a plan error, not an e-mail error", async () => {
  const state = await signupAction(
    initialSignupState,
    form({ email: "ana@acme.test", plan: "enterprise" }),
  );
  assert.equal(state.status, "invalid");
  if (state.status !== "invalid") return;
  assert.equal(state.errors.plan?.length, 1);
  assert.equal(state.errors.email, undefined);
});

test("a missing field is invalid, and the previous state is not trusted", async () => {
  const forged: SignupState = { status: "saved", email: "forged@evil.test" };
  const state = await signupAction(forged, form({}));
  assert.equal(state.status, "invalid");
});
