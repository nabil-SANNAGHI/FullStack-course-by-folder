// file: examples/1.11/solutions/ex-result-helpers/helpers.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { all, err, mapError, ok } from "./helpers.mts";
import type { Result } from "./helpers.mts";

type Equal<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;

function parse(text: string): Result<number, string> {
  return text === "1" ? ok(1) : err("bad");
}

test("mapError changes only an error", () => {
  assert.deepEqual(mapError(err("x"), (e) => e.length), err(1));
  assert.deepEqual(mapError(ok(5), (e: string) => e.length), ok(5));
});

test("all collects values and the first error wins", () => {
  assert.deepEqual(all([ok(1), ok(2)]), ok([1, 2]));
  assert.deepEqual(all([ok(1), err("a"), err("b")]), err("a"));
  assert.deepEqual(all([]), ok([]));
});

test("type tests: the error and value types move", () => {
  const input = parse("1");
  const lengths = mapError(input, (e) => e.length);
  const together = all([input, input]);
  const f: Equal<typeof lengths, Result<number, number>> = true;
  const g: Equal<typeof together, Result<number[], string>> = true;
  assert.equal([f, g].length, 2);
});
