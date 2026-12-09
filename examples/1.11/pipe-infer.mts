// file: examples/1.11/pipe-infer.mts
function reveal(_value: unknown): void {}

// Three type parameters: the first step's result B is the second step's input.
function pipe2<A, B, C>(first: (a: A) => B, second: (b: B) => C): (a: A) => C {
  return (a) => second(first(a));
}

// The second step has no annotation: its parameter type comes from the call.
const digits = pipe2(
  (totalMinor: number) => String(totalMinor),
  (text) => text.length,
);

reveal(digits);
console.log(digits(4000), digits(5));
