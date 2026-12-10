// file: examples/1.11/quiz/q1-inference.mts
function reveal(_value: unknown): void {} // read by the reveal tool

function first<T>(items: readonly T[]): T | undefined {
  return items[0];
}
function identity<T>(value: T): T {
  return value;
}
function pair<A, B>(a: A, b: B): [A, B] {
  return [a, b];
}

let copy = identity("draft");

reveal(first([1, 2]));
reveal(first([]));
reveal(identity("draft"));
reveal(copy);
reveal(pair("a", 1));
reveal(identity({ a: 1 }));
copy = "placed";
