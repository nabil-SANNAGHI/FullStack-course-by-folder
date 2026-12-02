// file: examples/1.4/equality.mts
import assert from "node:assert/strict";

const loose = (a: unknown, b: unknown): boolean => a == b; // == on any two values
console.log(loose(null, undefined), loose(null, 0), loose(0, ""), loose("0", false));
console.log(loose([], false), loose("1", 1), loose([1, 2], "1,2"), loose(1n, 1));

// annotated as number so tsc does not reject comparing the literals themselves
const nan: number = Number.NaN;
const zero: number = 0;
const negZero: number = -0; // the double with its sign bit set
console.log(nan === nan, Object.is(nan, nan), zero === negZero, Object.is(zero, negZero));
console.log(loose(nan, nan), loose(zero, negZero));

// SameValueZero: NaN equals NaN, 0 equals -0
console.log([nan].includes(nan), [nan].indexOf(nan), [negZero].includes(zero));
console.log(new Set([nan, nan]).size); // a Set keeps unique values (Chapter 1.5)

try {
  assert.equal(negZero, zero); // strict mode: compares with Object.is
} catch (error) {
  console.log(String(error).split("\n")[0]); // first line of the message only
}
