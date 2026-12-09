// file: examples/1.11/generic-basics.mts
// reveal() and revealType() do nothing at run time; examples/1.11/tools/reveal.mts
// reads them. revealType<T>() has a type parameter it never uses: that is the point,
// the tool only reads the type argument written at the call.
function reveal(_value: unknown): void {}
function revealType<T>(): void {}

// <T> declares a type parameter; T is then used like a type inside the signature.
function first<T>(items: readonly T[]): T | undefined {
  return items[0];
}

function identity<T>(value: T): T {
  return value;
}

function unknownFirst(items: readonly unknown[]): unknown {
  return items[0];
}

const prices = first([4000, 900]);
const sku = first(["MUG", "PEN"]);
const nothing = first([]);
const typed = first<string>([]); // an explicit type argument: no inference
const literal = identity("draft");
let copy = identity("draft");
const object = identity({ a: 1 });
const loose = unknownFirst([4000, 900]);

reveal(prices);
reveal(sku);
reveal(nothing);
reveal(typed);
reveal(literal);
reveal(copy);
reveal(object);
reveal(loose);
revealType<Promise<number>>();
revealType<Map<string, number>>();

copy = "placed";
console.log(prices, sku, nothing, typed, literal, copy, object, loose);
