// file: examples/1.11/const-param.mts
// reveal() does nothing at run time; tools/reveal.mts prints its argument's type.
function reveal(_value: unknown): void {}

function plain<T>(items: T): T {
  return items;
}
// const: infer the argument like an `as const` literal (Section 1.10.2).
function tuple<const T extends readonly unknown[]>(...items: T): T {
  return items;
}
// A mutable constraint cannot accept the readonly result, so const has no effect.
function bad<const T extends string[]>(items: T): T {
  return items;
}
function routes<const T extends Record<string, string>>(table: T): T {
  return table;
}

reveal(plain(["a", 1]));
reveal(tuple("a", 1));
reveal(bad(["a", "b"]));
reveal(routes({ home: "/" }));
console.log(tuple("a", 1), routes({ home: "/" }));
