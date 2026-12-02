// file: examples/1.5/solutions/ex-round-robin.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { roundRobin } from "./ex-round-robin.mts";

test("equal queues take turns", () => {
  const queues = new Map([["A", ["A1", "A2", "A3"]], ["B", ["B1", "B2", "B3"]]]);
  assert.equal([...roundRobin(queues)].join(" "), "A1 B1 A2 B2 A3 B3");
});

test("uneven and empty queues", () => {
  const queues = new Map([["A", ["A1", "A2", "A3"]], ["B", []], ["C", ["C1"]]]);
  assert.deepEqual([...roundRobin(queues)], ["A1", "C1", "A2", "A3"]);
  assert.deepEqual([...roundRobin(new Map())], []);
});

test("take stops early and closes the generator", () => {
  const queues = new Map([["A", ["A1", "A2", "A3"]], ["B", ["B1"]]]);
  const jobs = roundRobin(queues);
  assert.deepEqual(jobs.take(3).toArray(), ["A1", "B1", "A2"]);
  assert.deepEqual(jobs.next(), { value: undefined, done: true });
});
