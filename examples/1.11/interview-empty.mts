// file: examples/1.11/interview-empty.mts
// reveal() does nothing at run time; tools/reveal.mts prints its argument's type.
function reveal(_value: unknown): void {}

// T appears only inside the argument, so an empty array gives the compiler no candidate.
function same<T>(items: readonly T[]): readonly T[] {
  return items;
}

reveal(same([]));
reveal(same<string>([]));
console.log(same([]), same<string>([]));
