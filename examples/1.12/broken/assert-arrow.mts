// file: examples/1.12/broken/assert-arrow.mts
// An assertion function held in an arrow function without a type annotation.
const assertText = (value: unknown): asserts value is string => {
  if (typeof value !== "string") throw new TypeError("not text");
};

const input: unknown = JSON.parse('"MUG"');
assertText(input);
console.log(input.toUpperCase());
