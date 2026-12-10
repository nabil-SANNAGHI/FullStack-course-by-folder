// file: acme-orders/src/orders/order-state.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { orderId } from "../domain/ids.mts";
import { describeState, transition } from "./order-state.mts";
import type { OrderEvent, OrderState } from "./order-state.mts";

const id = orderId("A-1001");
const draft: OrderState = { status: "draft", id };
const placed: OrderState = { status: "placed", id };
const shipped: OrderState = { status: "shipped", id, trackingNumber: "TRK-9" };
const cancelled: OrderState = { status: "cancelled", id, reason: "late" };

// The state an event leads to, or the error message when it is refused.
function outcome(state: OrderState, event: OrderEvent): OrderState | string {
  const result = transition(state, event);
  return result.ok ? result.value : result.error.message;
}

test("the legal transitions", () => {
  assert.deepEqual(outcome(draft, { type: "place" }), placed);
  assert.deepEqual(outcome(placed, { type: "ship", trackingNumber: "TRK-9" }), shipped);
  assert.deepEqual(outcome(draft, { type: "cancel", reason: "late" }), cancelled);
  assert.deepEqual(outcome(placed, { type: "cancel", reason: "late" }), cancelled);
});

test("cancelling twice changes nothing, not even the reason", () => {
  assert.deepEqual(outcome(cancelled, { type: "cancel", reason: "other" }), cancelled);
});

test("every other transition is refused in the form of Section 1.3.8", () => {
  const ship: OrderEvent = { type: "ship", trackingNumber: "TRK-9" };
  const cancel: OrderEvent = { type: "cancel", reason: "late" };
  const place: OrderEvent = { type: "place" };
  assert.equal(outcome(placed, place), "cannot place: order A-1001 is placed");
  assert.equal(outcome(cancelled, place), "cannot place: order A-1001 is cancelled");
  assert.equal(outcome(draft, ship), "cannot ship: order A-1001 is draft");
  assert.equal(outcome(shipped, ship), "cannot ship: order A-1001 is shipped");
  assert.equal(outcome(shipped, cancel), "cannot cancel: order A-1001 is shipped");
});

test("a refusal is a ValidationError with code INVALID_INPUT", () => {
  const result = transition(shipped, { type: "place" });
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.error.name, "ValidationError");
    assert.equal(result.error.code, "INVALID_INPUT");
  }
});

test("describeState has one sentence per state", () => {
  assert.deepEqual([draft, placed, shipped, cancelled].map(describeState), [
    "order A-1001 is a draft",
    "order A-1001 is placed",
    "order A-1001 is shipped: TRK-9",
    "order A-1001 is cancelled: late",
  ]);
});

test("a run-time value outside the union reaches assertNever, which throws", () => {
  // The one justified `as` in this file: JSON from outside can hold any status, and
  // the compiler cannot know. Validating such input is Section 1.12.7.
  const rogue = { status: "lost", id } as unknown as OrderState;
  assert.throws(() => describeState(rogue), { message: /^unhandled value: / });
});
