// file: examples/1.2/solutions/ex-once.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { once } from "./ex-once.mts";

test("only the first call reaches the sender", () => {
  const sent: string[] = [];
  const sendConfirmation = once((orderId) => sent.push(orderId));
  sendConfirmation("A-1001");
  sendConfirmation("A-1001");
  sendConfirmation("A-1002");
  assert.deepEqual(sent, ["A-1001"]);
});

test("each wrapper keeps its own state", () => {
  const sent: string[] = [];
  const first = once((orderId) => sent.push(`first ${orderId}`));
  const second = once((orderId) => sent.push(`second ${orderId}`));
  first("A-1001");
  second("A-1002");
  first("A-1003");
  assert.deepEqual(sent, ["first A-1001", "second A-1002"]);
});
