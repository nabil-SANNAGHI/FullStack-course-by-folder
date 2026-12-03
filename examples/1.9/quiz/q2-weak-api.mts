// file: examples/1.9/quiz/q2-weak-api.mts
// Backs the answer to quiz question 2: compares what a Map and a WeakMap offer.
const strong = new Map<object, number>();
const weak = new WeakMap<object, number>();
console.log("Map: size", "size" in strong, "iterable", Symbol.iterator in strong);
console.log("WeakMap: size", "size" in weak, "iterable", Symbol.iterator in weak);
console.log("WeakMap clear():", "clear" in weak);
