// file: acme-orders/src/lib/result.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { andThen, attempt, err, map, ok, unwrapOr } from "./result.mts";
import type { Result } from "./result.mts";

// Equal (Section 1.11.5): true only when the two types are the same type.
type Equal<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;

// The results come out of functions, so the compiler sees Result<number, string> and
// not the narrower Ok<number> that an assignment would leave behind.
function parse(text: string): Result<number, string> {
  const n = Number(text);
  return Number.isInteger(n) ? ok(n) : err(`not a whole number: ${text}`);
}

test("ok and err build the two shapes", () => {
  assert.deepEqual(ok(3), { ok: true, value: 3 });
  assert.deepEqual(err("bad"), { ok: false, error: "bad" });
});

test("map changes an Ok and leaves an Err alone", () => {
  assert.deepEqual(map(parse("4"), (n) => n * 2), ok(8));
  assert.deepEqual(map(parse("x"), (n) => n * 2), err("not a whole number: x"));
});

test("andThen chains a step that may fail", () => {
  const positive = (n: number): Result<number, string> =>
    n > 0 ? ok(n) : err("not positive");
  assert.deepEqual(andThen(parse("5"), positive), ok(5));
  assert.deepEqual(andThen(parse("-5"), positive), err("not positive"));
  assert.deepEqual(andThen(parse("x"), positive), err("not a whole number: x"));
});

test("unwrapOr gives the value, or the fallback for an Err", () => {
  assert.equal(unwrapOr(parse("7"), 0), 7);
  assert.equal(unwrapOr(parse("x"), 0), 0);
});

test("attempt returns Ok for a function that returns", () => {
  assert.deepEqual(attempt(() => 42), ok(42));
});

test("attempt returns Err with the thrown value for a function that throws", () => {
  const boom = new RangeError("boom");
  const result = attempt((): number => {
    throw boom;
  });
  assert.deepEqual(result, err(boom));
  if (!result.ok) assert.equal(result.error, boom);
});

// Type tests (Section 1.10.8): `npm run typecheck` checks them; at run time each line
// is harmless.
test("type tests: map keeps E, unwrapOr keeps T, value needs the ok check", () => {
  const mapped = map(parse("4"), (n) => String(n));
  const mappedIsExact: Equal<typeof mapped, Result<string, string>> = true;
  assert.equal(mappedIsExact, true);
  const status = (): Result<"draft" | "placed", string> => ok("draft");
  assert.equal(unwrapOr(status(), "placed"), "draft");
  // @ts-expect-error NoInfer: "shipped" cannot widen T to a third status
  assert.equal(unwrapOr(status(), "shipped"), "draft");
  const result = parse("7");
  // @ts-expect-error `value` exists only on the Ok member: check `result.ok` first
  assert.equal(result.value, 7);
});
